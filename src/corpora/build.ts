import { join } from 'node:path';
import { atomicWrite, readManifest } from './manifest.js';
import { loadCandidates } from './extract.js';
import { checkProvenance, registries, registry } from '../core/license-audit.js';
import { deduplicate } from '../core/dedup.js';
import { corpusDigest, sha256, jsonl } from '../core/digest.js';

export function build(root: string) {
  const manifest = readManifest(root);
  const candidates = loadCandidates(root, manifest.sources);
  for (const c of candidates) checkProvenance(c, registry(c), manifest);
  const { cases, duplicates } = deduplicate(candidates);
  const files = registries.map(dir => {
    const rows = cases.filter(c => registry(c) === dir);
    const text = jsonl(rows);
    return { dir, text, info: { count: rows.length, sha256: sha256(text) } };
  });
  const index = { version: 1, total: cases.length, corpus_digest: corpusDigest(cases),
    registries: Object.fromEntries(files.map(f => [f.dir, f.info])), duplicates };
  for (const f of files) atomicWrite(join(root, f.dir, 'cases.jsonl'), f.text);
  atomicWrite(join(root, 'built-index.json'), JSON.stringify(index, null, 2) + '\n');
  return index;
}
