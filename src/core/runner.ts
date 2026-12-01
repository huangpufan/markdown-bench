import { connectStdio, type StdioAdapter } from './stdio-bridge.js';
import { Worker } from 'node:worker_threads';
import MarkdownIt from 'markdown-it';
import { micromark } from 'micromark';
import { gfm, gfmHtml } from 'micromark-extension-gfm';
import type { AdapterRequest, Axes, Case, Outcome, Profile } from './types.js';
import { applicable, buildReceipt, type RunIdentity } from './scorecard.js';
import { normalizeHtml } from './html-normalizer.js';
import { validateCase, validateProfile } from './schema-validator.js';
import { corpusDigest, orderedCases } from './digest.js';

// Reference rendering is fixed independently of the adapter and its options.
const referenceOptions = { allowDangerousHtml: true, extensions: [gfm()], htmlExtensions: [gfmHtml()] };
const renderReference = (markdown: string) => micromark(markdown, referenceOptions);
const astReference = new MarkdownIt({ html: true, linkify: false, typographer: false });
class Deadline extends Error {}
class AdapterWorker {
  worker?: Worker;
  closeProcess?: () => Promise<void>;
  constructor(readonly module: URL | StdioAdapter) {}
  async call(request: AdapterRequest, deadline: number): Promise<string> {
    const remaining = deadline - performance.now();
    if (remaining <= 0) throw new Deadline('Case deadline exceeded');
    if (!this.worker) {
      const js = this.module instanceof URL;
      const next = new Worker(new URL('./adapter-worker.mjs', import.meta.url), {
        workerData: js ? this.module.href : null, execArgv: [], stdin: !js, stdout: !js,
      });
      this.worker = next;
      if (!js) this.closeProcess = connectStdio(next, this.module);
      // An idle adapter can crash between requests. Its exit retires that instance.
      const retire = () => { if (this.worker === next) this.worker = undefined; };
      next.on('error', retire);
      next.once('exit', retire);
    }
    const worker = this.worker;
    return new Promise((resolve, reject) => {
      const done = () => {
        clearTimeout(timer);
        worker.off('error', error).off('exit', exit).off('message', message);
      };
      const error = (err: Error) => { done(); reject(err); };
      const exit = (code: number) => error(new Error('Adapter worker exited: ' + code));
      const message = (reply: { error?: string; output: string }) => {
        done();
        if (performance.now() > deadline) reject(new Deadline('Case deadline exceeded'));
        else if (reply.error !== undefined) reject(new Error(reply.error));
        else resolve(reply.output);
      };
      const timer = setTimeout(() => error(new Deadline('Case deadline exceeded')), remaining);
      worker.once('error', error).once('exit', exit).once('message', message);
      worker.postMessage(request);
    });
  }
  async close() {
    await Promise.all([this.closeProcess?.(), this.worker?.terminate()]);
    this.closeProcess = undefined;
    this.worker = undefined;
  }
}
function preservesLines(c: Case, output: string) {
  const source = c.input.markdown!;
  const edit = c.input.edit;
  if (!edit) return source === output;
  // Edit positions are half-open UTF-16 offsets. Anchor complete lines on both sides,
  // including their terminators, so inserted/deleted lines cannot shift the suffix test.
  let prefixEnd = 0;
  let suffixStart = source.length;
  for (const line of source.matchAll(/[^\r\n]*(?:\r\n|\r|\n)|[^\r\n]+$/g)) {
    const end = line.index! + line[0].length;
    if (end <= edit.start) prefixEnd = end;
    if (line.index! >= edit.end && line.index! > edit.start) {
      suffixStart = line.index!;
      break;
    }
  }
  return output.length >= prefixEnd + source.length - suffixStart &&
    output.startsWith(source.slice(0, prefixEnd)) && output.endsWith(source.slice(suffixStart));
}
function ast(markdown: string) {
  // Line maps describe the source spelling rather than document structure.
  return JSON.stringify(astReference.parse(markdown, {}), (key, value) =>
    ['map', 'markup', 'level'].includes(key) ? undefined : value);
}
async function evaluate(c: Case, adapter: AdapterWorker, deadline: number): Promise<Outcome> {
  const edit = c.input.edit;
  if (edit && (edit.end < edit.start || edit.end > c.input.markdown!.length))
    throw new Error('Edit offsets outside the source');
  const request: AdapterRequest = { direction: c.direction, dialect: c.dialect, input: c.input, options: c.options };
  const actual = await adapter.call(request, deadline);
  const result = (pass: boolean, expected: string, observed: string, reason: string, axes?: Axes): Outcome =>
    pass ? { case_id: c.id, status: 'passed_strict', axes } :
      { case_id: c.id, status: 'failed', reason, actual: observed, expected, axes };
  if (c.direction === 'md->html') {
    const expected = c.expected.html ?? c.expected.semantic_html!;
    const pass = c.equivalence_mode === 'byte_exact' ? expected === actual : normalizeHtml(expected) === normalizeHtml(actual);
    return result(pass, expected, actual, 'Rendered HTML differs');
  }
  const secondRequest = { ...request, input: { markdown: actual } } as AdapterRequest;
  if (c.direction === 'html->md') secondRequest.input = { html: renderReference(actual) };
  if (c.direction === 'md->edit->md') secondRequest.direction = 'md->md:roundtrip';
  const second = await adapter.call(secondRequest, deadline);
  const target = c.expected.markdown;
  const intendedHtml = c.expected.semantic_html ?? c.input.html ??
    renderReference(c.direction === 'md->edit->md' ? target! : c.input.markdown!);
  const rendered = renderReference(actual);
  const axes: Axes = { second_save_idempotent: actual === second,
    semantic_html_equivalent: normalizeHtml(intendedHtml) === normalizeHtml(rendered) };
  if (target !== undefined) axes.byte_exact = target === actual;
  if (['md->md:roundtrip', 'md->edit->md'].includes(c.direction)) axes.unrelated_lines_preserved = preservesLines(c, actual);
  if (c.expected.preserve_unchanged_lines && !axes.unrelated_lines_preserved)
    return result(false, target ?? '', actual, 'Unrelated source lines changed', axes);
  switch (c.equivalence_mode) {
    case 'canonical_idempotent':
      if (!axes.second_save_idempotent) return result(false, actual, second, 'Second save changed output', axes);
      return result(axes.byte_exact === true, target!, actual, 'Canonical Markdown differs', axes);
    case 'byte_exact': return result(axes.byte_exact === true, target!, actual, 'Markdown bytes differ', axes);
    case 'ast_semantic': return result(ast(target!) === ast(actual), target!, actual, 'Reference AST differs', axes);
    case 'lossy_contract':
      if (target !== undefined) return result(target === actual, target, actual, 'Declared Markdown target differs', axes);
      return result(axes.semantic_html_equivalent!, intendedHtml, rendered, 'Declared semantic target differs', axes);
    case 'html_semantic': return result(axes.semantic_html_equivalent!, intendedHtml, rendered, 'Reference HTML differs', axes);
  }
}
export interface RunOptions extends RunIdentity { corpus_digest: string; timeout_ms?: number }
/** The module exports transform(AdapterRequest). Supply the complete universe and its published digest. */
export async function runBenchmark(cases: Case[], profile: Profile, module: URL | StdioAdapter, options: RunOptions) {
  const timeout = options.timeout_ms ?? 2000;
  if (!Number.isFinite(timeout) || timeout <= 0 || timeout > 2 ** 31 - 1) throw new Error('Invalid timeout_ms');
  const adapter = new AdapterWorker(module);
  const outcomes: Outcome[] = [];
  try {
    if (validateProfile(profile) && corpusDigest(cases) === options.corpus_digest) {
      for (const c of orderedCases(cases)) {
        if (!validateCase(c) || !applicable(c, profile)) continue;
        if (c.track !== 'T1' && c.track !== 'T2') {
          outcomes.push({ case_id: c.id, status: 'skipped', reason: 'Runner supports T1 and T2' });
          continue;
        }
        try {
          const deadline = performance.now() + timeout;
          const outcome = await evaluate(c, adapter, deadline);
          if (performance.now() > deadline) throw new Deadline('Case deadline exceeded');
          outcomes.push(outcome);
        } catch (err) {
          outcomes.push({ case_id: c.id, status: err instanceof Deadline ? 'timed_out' : 'errored', reason: String(err) });
          await adapter.close();
        }
      }
    }
  } finally { await adapter.close(); }
  return buildReceipt(cases, profile, options.corpus_digest, outcomes, options);
}
