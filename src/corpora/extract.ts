import { basename, join, posix } from 'node:path';
import { parse, serialize, type DefaultTreeAdapterTypes as Dom } from 'parse5';
import type { Case } from '../core/types.js';
import { cc, readJson, readPinned, type FilePin, type Source } from './manifest.js';

interface Example { markdown: string; html: string; title: string; flags: string[] }
const fence = '`'.repeat(32);
function specBlocks(raw: string, section: string) {
  const lines = raw.split('\n');
  const result: Example[] = [];
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    if (/^#{1,6} /.test(line)) section = line.replace(/^#+ /, '');
    if (!line.startsWith(fence + ' example')) continue;
    const flags = line.slice(fence.length + 8).trim().split(/\s+/).filter(Boolean);
    const half = (terminator: string) => {
      const start = ++i;
      while (i < lines.length && lines[i] !== terminator) i++;
      if (i === lines.length) throw new Error('Unclosed spec block in ' + section);
      return lines.slice(start, i).map(l => l.replaceAll('→', '\t') + '\n').join('');
    };
    result.push({ markdown: half('.'), html: half(fence), title: section, flags });
  }
  if (!result.length) throw new Error('No examples in ' + section);
  return result;
}
function dotBlocks(raw: string) {
  const parts = raw.split(/^\.\r?$(?:\n|$)/m);
  if ((parts.length - 1) % 3 || parts.at(-1)?.trim()) throw new Error('Malformed markdown-it fixture');
  const result: Example[] = [];
  for (let i = 0; i + 3 < parts.length; i += 3) {
    result.push({ title: parts[i].trim(), markdown: parts[i + 1], html: parts[i + 2], flags: [] });
  }
  return result;
}
function* elements(node: Dom.ParentNode): Generator<Dom.Element> {
  for (const child of node.childNodes) {
    if ('tagName' in child) { yield child; yield* elements(child); }
  }
}
const attr = (el: Dom.Element, key: string) => el.attrs.find(a => a.name === key)?.value;
const hasClass = (el: Dom.Element, name: string) => attr(el, 'class')?.split(/\s+/).includes(name);
function textContent(el: Dom.ParentNode): string {
  return el.childNodes.map(c => 'value' in c ? c.value : 'childNodes' in c ? textContent(c) : '').join('');
}
const featureMap: Record<string, string> = { ENABLE_MATH: 'math_dollars', ENABLE_FOOTNOTES: 'footnotes',
  ENABLE_WIKILINKS: 'wikilinks', ENABLE_TABLES: 'tables', 'Tables': 'tables', 'Task list items': 'task_lists',
  'Strikethrough': 'strikethrough', 'Autolinks': 'autolinks', 'Disallowed Raw HTML': 'tagfilter' };
function feature(key: string) {
  if (!featureMap[key]) throw new Error('Unknown extension: ' + key);
  return featureMap[key];
}
type Data = Pick<Case, 'input' | 'expected'> & Partial<Omit<Case, 'input' | 'expected' | 'provenance'>>;
function makeCase(s: Source, f: FilePin, upstreamId: string, local: string, data: Data): Case {
  const id = `${(data.track ?? 'T1').toLowerCase()}:${s.id}:${local}`;
  return { id, track: 'T1', subtrack: 'extensions', dedup_key: id, dialect: 'agnostic', required_features: [],
    direction: 'md->html', equivalence_mode: 'html_semantic', section: basename(f.path), title: local,
    notes: '', options: {}, ...data,
    provenance: { upstream_repo: s.repo, upstream_commit: s.commit, upstream_path: f.path,
      upstream_id: upstreamId, license: f.license_overrides?.[upstreamId] ?? s.license, clean_room: false } };
}
const pad = (n: number) => String(n).padStart(3, '0');
function snapshotCases(s: Source, f: FilePin, raw: string, contents: Map<string, string>) {
  const section = f.path.split('/').at(-3)!;
  // Jest escapes only backslash, backtick and interpolation starts in template literals.
  const decode = (v: string) => v.replace(/\\(\\|`|\$\{)/g, '$1');
  const entries = [...raw.matchAll(/^exports\[`([^`]+)`\] = `\n([\s\S]*?)^`;$/gm)];
  if (!entries.length || entries.length !== raw.split(/^exports\[/m).length - 1) throw new Error('Malformed snapshots');
  return entries.flatMap(([, key, body]) => {
    const header = /^(.+\.md) - (\{.*\}) format 1$/.exec(key);
    if (!header) throw new Error('Unknown snapshot key: ' + key);
    const path = posix.join(posix.dirname(posix.dirname(f.path)), header[1]);
    const input = contents.get(path);
    if (input === undefined) return []; // Only fixture files selected in the manifest.
    const match = /^=+options=+\n([\s\S]*?)\n=+input=+\n([\s\S]*?)\n=+output=+\n([\s\S]*?)\n={80}\n$/.exec(body);
    if (!match || decode(match[2]) !== input) throw new Error('Snapshot and pinned input disagree: ' + path);
    const options = { parser: 'markdown', printWidth: 80, ...JSON.parse(header[2]) };
    return [makeCase(s, f, key, section + ':' + encodeURIComponent(key), { track: 'T2', subtrack: 'format-canonical',
      direction: 'md->md:format', equivalence_mode: 'canonical_idempotent', section, title: key,
      input: { markdown: input }, expected: { markdown: decode(match[3]) }, options, notes: 'Pinned input: ' + path })];
  });
}
interface Gfm { example: number; section: string; html: string; markdown: string }
export function extractSources(root: string, sources: Source[]) {
  const cases: Case[] = [];
  const gfmInputs = new Map<string, string>();
  // Process canonical producers first regardless of manifest order.
  const priority = (s: Source) => s.id === 'commonmark' ? 0 : s.id === 'gfm' ? 1 : 2;
  for (const s of [...sources].sort((a, b) => priority(a) - priority(b))) {
    const contents = new Map(s.files.map(f => [f.path, readPinned(root, s, f)]));
    for (const f of s.files) {
      const raw = contents.get(f.path)!;
      const stem = basename(f.path, '.txt');
      if (s.id === 'gfm') {
        for (const ex of JSON.parse(raw) as Gfm[]) {
          const section = ex.section.replace(/^\[extension\] /, '');
          const key = 'gfm@0.29#' + ex.example;
          gfmInputs.set(ex.markdown, key);
          cases.push(makeCase(s, f, String(ex.example), 'ex-' + pad(ex.example), {
            id: 't1:gfm@0.29:ex-' + pad(ex.example), subtrack: 'gfm', dialect: 'gfm',
            dedup_key: key, section, title: section + ' ' + ex.example, required_features: [feature(section)],
            input: { markdown: ex.markdown }, expected: { html: ex.html } }));
        }
      } else if (['commonmark', 'pulldown', 'pulldown-gfm', 'markdown-it'].includes(s.id)) {
        const examples = s.id === 'markdown-it' ? dotBlocks(raw) : specBlocks(raw, stem);
        const baseFlags = raw.match(/^Parser options: (.*)$/m)?.[1].match(/ENABLE_[A-Z_]+/g) ?? [];
        examples.forEach((ex, index) => {
          const n = index + 1;
          const local = stem + ':' + n;
          const c = makeCase(s, f, local, local, { title: ex.title || local, section: ex.title || stem,
            input: { markdown: ex.markdown }, expected: { html: ex.html } });
          if (s.id === 'commonmark') {
            c.id = 't1:commonmark@0.31.2:ex-' + pad(n);
            c.provenance.upstream_id = String(n);
            c.dedup_key = 'commonmark@0.31.2#' + n;
            c.subtrack = c.dialect = 'commonmark';
          } else if (s.id === 'pulldown') {
            c.required_features = [...new Set([...baseFlags, ...ex.flags].map(feature))];
          } else {
            const aliases: Record<string, string> = { gfm_table: 'tables', gfm_tasklist: 'task_lists', gfm_strikethrough: 'strikethrough' };
            c.required_features = [aliases[stem] ?? stem];
            const key = gfmInputs.get(ex.markdown.replace(/\n$/, ''));
            if (key) {
              if (c.provenance.license !== cc) throw new Error('GFM mirror needs a license override: ' + local);
              c.dedup_key = key;
            }
            if (s.id === 'markdown-it') {
              c.section = stem;
              c.options = { html: true, langPrefix: '', linkify: true, typographer: true };
              if (!c.required_features.includes('typographer') &&
                  [...'“”‘’—–…'].some(mark => ex.html.includes(mark) && !ex.markdown.includes(mark))) {
                c.required_features.push('typographer');
              }
            }
          }
          cases.push(c);
        });
      } else if (s.id === 'prettier') {
        if (f.path.endsWith('.snap')) cases.push(...snapshotCases(s, f, raw, contents));
      } else if (s.id === 'turndown') {
        let ordinal = 0;
        for (const el of elements(parse(raw))) {
          if (!hasClass(el, 'case')) continue;
          const children = [...elements(el)];
          const input = children.find(e => hasClass(e, 'input'));
          const expected = children.find(e => e.tagName === 'pre' && hasClass(e, 'expected'));
          const title = attr(el, 'data-name');
          if (!input || !expected || !title) throw new Error('Malformed Turndown case: ' + title);
          ordinal++;
          cases.push(makeCase(s, f, ordinal + ': ' + title, 'ex-' + pad(ordinal), { track: 'T2', subtrack: 'html-to-markdown',
            direction: 'html->md', equivalence_mode: 'byte_exact', section: 'Turndown', title,
            input: { html: serialize(input) }, expected: { markdown: textContent(expected) },
            options: JSON.parse(attr(el, 'data-options') ?? '{}') }));
        }
      } else if (s.id === 'asitis') {
        cases.push(makeCase(s, f, f.path, stem, { track: 'T2', subtrack: 'roundtrip-fidelity',
          direction: 'md->md:roundtrip', equivalence_mode: 'byte_exact', section: 'AsItIs',
          title: basename(f.path), input: { markdown: raw }, expected: { markdown: raw, preserve_unchanged_lines: true } }));
      } else throw new Error('No extractor for ' + s.id);
    }
  }
  return cases;
}

export const cleanFiles = ['t1-dialect-probes.json', 't2-roundtrip-cleanroom.json'];
export function loadCandidates(root: string, sources: Source[]) {
  const candidates = extractSources(root, sources);
  for (const f of cleanFiles) {
    const rows: Case[] = readJson(join(root, 'clean-room', f));
    for (const c of rows) {
      if (!c.provenance.clean_room || c.provenance.upstream_path !== 'corpora/clean-room/' + f)
        throw new Error('Invalid authored source: ' + f);
    }
    candidates.push(...rows);
  }
  return candidates;
}
