import { mkdtempSync, cpSync, writeFileSync, readFileSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { fileURLToPath } from 'node:url';
import { expect, it } from 'vitest';
import { readBuilt, auditLicenses, checkProvenance } from '../src/core/license-audit.js';
import { build } from '../src/corpora/build.js';
import { cc, readManifest, readJson, sync } from '../src/corpora/manifest.js';
import { sha256 } from '../src/core/digest.js';

const root = fileURLToPath(new URL('../corpora', import.meta.url));
const manifest = readManifest(root);
const cases = readBuilt(root).flatMap(r => r.rows);
it('covers the pinned populations and preserves all canonical IDs and multi-feature directives', () => {
  const counts = Object.fromEntries(manifest.sources.map(s =>
    [s.id, cases.filter(c => c.provenance.upstream_repo === s.repo &&
      s.files.some(f => f.path === c.provenance.upstream_path)).length]));
  expect(counts).toEqual({ commonmark: 652, gfm: 28, pulldown: 100, 'pulldown-gfm': 1,
    'markdown-it': 64, prettier: 120, turndown: 147, asitis: 6 });
  const cm = cases.filter(c => c.subtrack === 'commonmark');
  expect(cm.map(c => c.id)).toEqual(Array.from({ length: 652 }, (_, i) => 't1:commonmark@0.31.2:ex-' + String(i + 1).padStart(3, '0')));
  expect(cm[0].input.markdown).toContain('\t');
  expect(cm[0].expected.html).toContain('\t');
  const gfm = cases.filter(c => c.subtrack === 'gfm');
  const features = Object.fromEntries(['tables', 'task_lists', 'strikethrough', 'autolinks', 'tagfilter']
    .map(f => [f, gfm.filter(c => c.required_features.includes(f)).length]));
  expect(features).toEqual({ tables: 8, task_lists: 2, strikethrough: 3, autolinks: 14, tagfilter: 1 });
  expect(JSON.stringify(gfm)).not.toContain('shouldFail');
  expect(cases.filter(c => c.required_features.includes('math_dollars') && c.required_features.includes('tables'))).toHaveLength(3);
  const html2md = cases.filter(c => c.direction === 'html->md');
  expect(html2md.filter(c => Object.keys(c.options).length)).toHaveLength(22);
  expect(html2md.some(c => c.expected.markdown?.includes('\u00a0'))).toBe(true);
  expect(cases.filter(c => c.provenance.clean_room && c.track === 'T1')).toHaveLength(20);
  expect(cases.filter(c => c.provenance.clean_room && c.track === 'T2')).toHaveLength(25);
  for (const c of cases.filter(c => c.input.edit)) {
    const { start, end, replacement } = c.input.edit!;
    expect(c.input.markdown!.slice(0, start) + replacement + c.input.markdown!.slice(end)).toBe(c.expected.markdown);
  }
  for (const c of cases.filter(c => c.provenance.upstream_repo?.startsWith('Katta041/'))) {
    const f = manifest.sources.find(s => s.id === 'asitis')!.files.find(f => f.path === c.provenance.upstream_path)!;
    expect(sha256(c.expected.markdown!)).toBe(f.sha256);
  }
});
it('checks schema, actual license boundaries, path, revision and per-example overrides', () => {
  expect(auditLicenses(root)).toHaveLength(1163);
  const c = cases.find(c => c.subtrack === 'gfm')!;
  expect(() => checkProvenance(c, 'permissive', manifest)).toThrow(/Misplaced/);
  for (const p of [{ license: 'AGPL-3.0-only' }, { license: 'MIT' }, { upstream_path: 'unknown.md' },
    { upstream_commit: '0'.repeat(40) }, { upstream_commit: 'HEAD' }]) {
    const modified = { ...c, provenance: { ...c.provenance, ...p } };
    expect(() => checkProvenance(modified, modified.provenance.license === cc ? 'cc-by-sa-4.0' : 'permissive', manifest)).toThrow();
  }
});
it('rebuilds byte-identically and rejects tampering and absent notices through the audit entrypoint', async () => {
  const copy = mkdtempSync(join(tmpdir(), 'markdown-bench-test-'));
  try {
    cpSync(root, copy, { recursive: true });
    const index = readJson(join(root, 'built-index.json'));
    expect(build(copy)).toEqual(index);
    expect(index.duplicates).toHaveLength(21);
    const notice = join(copy, 'cc-by-sa-4.0/ATTRIBUTION.md');
    rmSync(notice);
    expect(() => auditLicenses(copy)).toThrow(/ATTRIBUTION/);
    cpSync(join(root, 'cc-by-sa-4.0/ATTRIBUTION.md'), notice);
    const file = join(copy, 'permissive/cases.jsonl');
    writeFileSync(file, readFileSync(file, 'utf8').replace('"MIT"', '"GPL-3.0-only"'));
    expect(() => auditLicenses(copy)).toThrow(/Forbidden license/);
    const raw = join(copy, 'raw-cache/commonmark/spec.txt');
    writeFileSync(raw, 'modified');
    await expect(sync(copy)).rejects.toThrow(/SHA-256/);
    expect(() => build(copy)).toThrow(/SHA-256/);
    expect(() => auditLicenses(copy)).toThrow(/SHA-256/);
    for (const license of ['GPL', 'AGPL', 'LGPL', 'BUSL', 'BSL', 'PolyForm', 'SSPL', 'NOASSERTION']) {
      const m = structuredClone(manifest);
      m.sources[0].license = license;
      writeFileSync(join(copy, 'manifest.json'), JSON.stringify(m));
      expect(() => readManifest(copy)).toThrow(/Forbidden license/);
    }
  } finally { rmSync(copy, { recursive: true, force: true }); }
});
