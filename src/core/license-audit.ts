import { readFileSync, readdirSync } from 'node:fs';
import { join, relative } from 'node:path';
import { assertCase } from './schema-validator.js';
import type { Case } from './types.js';
import { cc, permissive, readManifest, type Manifest } from '../corpora/manifest.js';
import { corpusDigest, sha256 } from './digest.js';
import { deduplicate } from './dedup.js';

import { cleanFiles, loadCandidates } from '../corpora/extract.js';

export const registries = ['cc-by-sa-4.0', 'permissive', 'clean-room'] as const;
export type Registry = typeof registries[number];

export function registry(c: Case): Registry {
  if (c.provenance.clean_room) return 'clean-room';
  return c.provenance.license === cc ? 'cc-by-sa-4.0' : 'permissive';
}
export function checkProvenance(c: Case, dir: Registry, manifest: Manifest) {
  assertCase(c);
  const p = c.provenance;
  if (registry(c) !== dir) throw new Error('Misplaced case: ' + c.id);
  if (p.clean_room) {
    if (p.license !== 'MIT' || !cleanFiles.some(f => p.upstream_path === 'corpora/clean-room/' + f))
      throw new Error('Invalid clean-room origin: ' + c.id);
    return;
  }
  if (![cc, ...permissive].includes(p.license)) throw new Error('Forbidden license: ' + p.license);
  const source = manifest.sources.find(s => s.repo === p.upstream_repo && s.commit === p.upstream_commit &&
    s.files.some(f => f.path === p.upstream_path));
  const file = source?.files.find(f => f.path === p.upstream_path);
  if (!source || !file || p.license !== (file.license_overrides?.[p.upstream_id] ?? source.license))
    throw new Error('No matching manifest pin/license: ' + c.id);
}
function unexpectedRegistry(root: string, dir = root): void {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name);
    if (path === join(root, 'raw-cache')) continue;
    if (entry.isDirectory()) unexpectedRegistry(root, path);
    else if (entry.name.endsWith('.jsonl') && !registries.some(key => relative(root, path) === key + '/cases.jsonl'))
      throw new Error('Unexpected registry: ' + path);
  }
}
export function readBuilt(root: string) {
  return registries.map(dir => {
    const bytes = readFileSync(join(root, dir, 'cases.jsonl'));
    const rows: Case[] = bytes.toString('utf8').trimEnd().split('\n').filter(Boolean).map(line => JSON.parse(line));
    return { dir, rows, hash: sha256(bytes) };
  });
}
export function auditLicenses(root: string) {
  const manifest = readManifest(root);
  const replay = deduplicate(loadCandidates(root, manifest.sources));
  for (const path of ['cc-by-sa-4.0/ATTRIBUTION.md', 'cc-by-sa-4.0/LICENSE.CC-BY-SA-4.0', 'permissive/ATTRIBUTION.md']) {
    if (!readFileSync(join(root, path), 'utf8').trim()) throw new Error('Empty notice: ' + path);
  }
  unexpectedRegistry(root);
  const index = JSON.parse(readFileSync(join(root, 'built-index.json'), 'utf8'));
  const cases = readBuilt(root).flatMap(({ dir, rows, hash }) => {
    for (const c of rows) checkProvenance(c, dir, manifest);
    if (hash !== index.registries[dir]?.sha256 || rows.length !== index.registries[dir]?.count)
      throw new Error('Registry digest/count mismatch: ' + dir);
    return rows;
  });
  if (deduplicate(cases).duplicates.length) throw new Error('Duplicate canonical key in registries');
  if (corpusDigest(cases) !== index.corpus_digest || cases.length !== index.total) throw new Error('Invalid corpus digest/count');
  if (corpusDigest(replay.cases) !== index.corpus_digest || JSON.stringify(index.duplicates) !== JSON.stringify(replay.duplicates))
    throw new Error('Built corpus or mirror log differs from verified source extraction');
  return cases;
}
