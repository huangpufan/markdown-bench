import { readFileSync, mkdirSync, renameSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { randomUUID } from 'node:crypto';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { sha256 } from '../core/digest.js';

export const permissive = ['MIT', 'BSD-2-Clause', 'BSD-3-Clause', 'Apache-2.0', 'ISC'];
export const cc = 'CC-BY-SA-4.0';
export interface FilePin { path: string; sha256: string; license_overrides?: Record<string, string> }
export interface Source { id: string; repo: string; commit: string; license: string; files: FilePin[] }
export interface Manifest { version: number; sources: Source[] }
export const readJson = (path: string) => JSON.parse(readFileSync(path, 'utf8'));
const pathPart = /^[a-zA-Z0-9_@.-]+$/;
const safeSegment = (part: string) => pathPart.test(part) && part !== '.' && part !== '..';
function onlyKeys(object: object, keys: string[]) {
  for (const key of Object.keys(object)) if (!keys.includes(key)) throw new Error('Unexpected manifest field: ' + key);
}
export function readManifest(root: string): Manifest {
  const m: Manifest = readJson(join(root, 'manifest.json'));
  onlyKeys(m, ['version', 'sources']);
  if (m.version !== 1 || !Array.isArray(m.sources) || !m.sources.length) throw new Error('Invalid manifest');
  const ids = new Set<string>();
  for (const s of m.sources) {
    onlyKeys(s, ['id', 'repo', 'commit', 'license', 'files']);
    if (!safeSegment(s.id) || ids.has(s.id) || s.repo.split('/').length !== 2 ||
        !s.repo.split('/').every(safeSegment) || !/^[a-f0-9]{40}$/.test(s.commit)) throw new Error('Invalid manifest source: ' + s.id);
    ids.add(s.id);
    const paths = new Set<string>();
    if (!s.files.length) throw new Error('Missing files: ' + s.id);
    for (const f of s.files) {
      onlyKeys(f, ['path', 'sha256', 'license_overrides']);
      if (!f.path.split('/').every(safeSegment) || paths.has(f.path) || !/^[0-9a-f]{64}$/.test(f.sha256))
        throw new Error('Invalid file pin: ' + f.path);
      paths.add(f.path);
      for (const license of [s.license, ...Object.values(f.license_overrides ?? {})]) {
        if (![cc, ...permissive].includes(license)) throw new Error('Forbidden license: ' + license);
      }
    }
  }
  return m;
}
export function verifyBytes(bytes: Buffer, pin: FilePin) {
  if (sha256(bytes) !== pin.sha256) throw new Error('SHA-256 mismatch: ' + pin.path);
  return bytes;
}
export const cachePath = (root: string, s: Source, f: FilePin) => join(root, 'raw-cache', s.id, f.path);
export function readPinned(root: string, source: Source, file: FilePin): string {
  return verifyBytes(readFileSync(cachePath(root, source, file)), file).toString('utf8');
}
export function atomicWrite(path: string, data: string | Buffer) {
  mkdirSync(dirname(path), { recursive: true });
  const tmp = path + '.' + randomUUID() + '.tmp';
  writeFileSync(tmp, data);
  renameSync(tmp, path);
}
const exec = promisify(execFile);
async function syncFile(root: string, s: Source, f: FilePin) {
  const path = cachePath(root, s, f);
  try {
    verifyBytes(readFileSync(path), f);
    return;
  } catch (err) {
    if ((err as NodeJS.ErrnoException).code !== 'ENOENT') throw err;
  }
  const opts = { encoding: 'buffer' as const, maxBuffer: 16 * 1024 * 1024, timeout: 90000 };
  let bytes: Buffer;
  try {
    const url = `https://raw.githubusercontent.com/${s.repo}/${s.commit}/${f.path}`;
    bytes = (await exec('curl', ['-fsSL', '--retry', '2', '--max-time', '25', url], opts)).stdout;
  } catch {
    bytes = (await exec('gh', ['api', '--method', 'GET', '-H', 'Accept: application/vnd.github.raw+json',
      `repos/${s.repo}/contents/${f.path}?ref=${s.commit}`], opts)).stdout;
  }
  atomicWrite(path, verifyBytes(bytes, f));
}
export async function sync(root: string) {
  const queue = readManifest(root).sources.flatMap(s => s.files.map(f => ({ s, f })));
  let position = 0;
  async function worker() {
    while (position < queue.length) {
      const { s, f } = queue[position++];
      await syncFile(root, s, f);
    }
  }
  await Promise.all(Array.from({ length: Math.min(queue.length, 8) }, worker));
  return queue.length;
}
