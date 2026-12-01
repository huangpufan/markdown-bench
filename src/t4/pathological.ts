import { Worker, parentPort, workerData } from 'node:worker_threads';
import control from '../../corpora/clean-room/t4-pathological.json' with { type: 'json' };
import { engines, stressPipelines, type Engine, type StreamArm } from './types.js';
import { sha256 } from '../core/digest.js';

// tsx registers the TypeScript entry inside each new Node worker.
const workerProgram = `
  const { workerData } = require('node:worker_threads');
  require('tsx/esm/api').tsImport(workerData.entry, workerData.entry);
`;

if (parentPort && workerData?.t4Render) {
  const port = parentPort;
  const { renderer } = await import('./index.js');
  const repair = workerData.id === 'remend-marked' ? (await import('remend')).default : null;
  const render = await renderer(repair ? 'marked-gfm' : workerData.id);
  port.on('message', async ({ markdown, oneShot }) => {
    try {
      const start = performance.now();
      const html = await render(repair && !oneShot ? repair(markdown) : markdown);
      port.postMessage({ html, ms: performance.now() - start });
    } catch (error) { port.postMessage({ error: String(error) }); }
  });
  port.postMessage('ready');
}

export class DeadlineError extends Error {}
type Sample = { html: string; ms: number };

export async function withWorker<T>(id: Engine | StreamArm,
  use: (render: (markdown: string, oneShot?: boolean) => Promise<Sample>) => Promise<T>, deadline = 500) {
  const worker = new Worker(workerProgram, {
    eval: true, execArgv: [], workerData: { id, entry: import.meta.url, t4Render: true }
  });
  function receive(timeout: number): Promise<'ready' | Sample | { error: string }> {
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => { clear(); reject(new DeadlineError('Worker deadline exceeded')); }, timeout);
      function clear() {
        clearTimeout(timer);
        worker.off('message', message).off('error', failure).off('exit', exit);
      }
      function failure(error: Error) { clear(); reject(error); }
      function exit(code: number) { failure(new Error('Worker exited with code ' + code)); }
      function message(value: 'ready' | Sample | { error: string }) { clear(); resolve(value); }
      worker.once('message', message).once('error', failure).once('exit', exit);
    });
  }
  try {
    if (await receive(15000) !== 'ready') throw new Error('Unexpected worker initialization');
    return await use(async (markdown, oneShot = false) => {
      const response = receive(deadline);
      worker.postMessage({ markdown, oneShot });
      const sample = await response;
      if (sample === 'ready') throw new Error('Unexpected second ready message');
      if ('error' in sample) throw new Error(sample.error);
      return sample;
    });
  } finally { await worker.terminate(); }
}

function notes(sections: number) {
  return Array.from({ length: sections }, (_, i) =>
    `## Station ${i + 1}\n\n- Record the **bearing**.\n- Inspect the [map](https://example.org/map).\n`
  ).join('\n');
}

type PathologicalSpec = typeof control.classes[number];
export function buildPathologicalInput(spec: PathologicalSpec, n: number): string {
  switch (spec.kind) {
    case 'repeat':
      return (spec.unit ?? '').repeat(n) + (spec.suffix ?? '');
    case 'stepped-list':
      return Array.from({ length: n }, (_, i) => '  '.repeat(i) + '- item').join('\n') + '\n';
    case 'backtick-ladder':
      return Array.from({ length: n }, (_, i) => '`'.repeat((i % 20) + 1) + 'x').join(' ');
    case 'link-refs':
      return Array.from({ length: n }, (_, i) => `[r${i}]: https://example.org/${i}`).join('\n') +
        '\n\n' + Array.from({ length: Math.min(n, 200) }, (_, i) => `[x${i}][missing${i}]`).join(' ');
    case 'pipe-table':
      return '| a | b | c |\n| --- | --- | --- |\n' + '| 1 | 2 | 3 |\n'.repeat(n);
    case 'wide-table': {
      const columns = Array.from({ length: n }, (_, i) => 'c' + i).join(' | ');
      const values = Array.from({ length: n }, (_, i) => String(i)).join(' | ');
      return `| ${columns} |\n${'| --- '.repeat(n)}|\n| ${values} |\n| ${values} |\n`;
    }
    case 'domains':
      return Array.from({ length: n }, (_, i) => `www.station${i}.example.org `).join('');
    case 'footnotes': {
      const refs = Array.from({ length: n }, (_, i) => `[^f${i}]`);
      return refs.join(' ') + '\n\n' + refs.filter((_, i) => i % 2 === 0)
        .map(ref => `${ref}: Station note`).join('\n');
    }
    case 'open-attributes':
      return '<a ' + Array.from({ length: n }, (_, i) => `data-c${i}="y"`).join(' ');
    case 'nested-links':
      return '['.repeat(n) + 'station' + '](guide)'.repeat(n);
    case 'autolink-parens':
      return 'https://example.org/' + '('.repeat(n) + 'x' + ')'.repeat(n);
    case 'setext-underline':
      return 'Heading\n' + '='.repeat(n) + '\n';
    default:
      throw new Error(`Unknown pathological kind: ${spec.kind}`);
  }
}

export async function runPathologicalClasses(deadline = 500) {
  const rows = [];
  for (const pipeline of stressPipelines) {
    let passed = 0;
    let timeouts = 0;
    let errors = 0;
    let maxMs: number | null = null;
    const warnings: string[] = [];
    const results = [];
    for (const spec of control.classes) {
      const smallMd = buildPathologicalInput(spec, spec.small_n);
      const largeMd = buildPathologicalInput(spec, spec.large_n);
      let smallMs: number | null = null;
      let largeMs: number | null = null;
      let status: 'passed' | 'timeout' | 'error' = 'passed';
      try {
        await withWorker(pipeline, async render => {
          await render(notes(1));
          smallMs = (await render(smallMd)).ms;
          largeMs = (await render(largeMd)).ms;
        }, deadline);
        passed++;
        if (largeMs !== null) maxMs = maxMs === null ? largeMs : Math.max(maxMs, largeMs);
      } catch (error) {
        status = error instanceof DeadlineError ? 'timeout' : 'error';
        if (status === 'timeout') timeouts++;
        else errors++;
      }
      const ratio = largeMs !== null && smallMs !== null && smallMs > 0 ? largeMs / smallMs : null;
      const superlinear = ratio !== null && largeMs !== null ? largeMs > 20 && ratio > 25 : false;
      if (superlinear) warnings.push(spec.id);
      results.push({ id: spec.id, status, small_ms: smallMs, large_ms: largeMs, scaling_ratio: ratio, superlinear_warning: superlinear });
    }
    rows.push({
      pipeline,
      passed,
      total: control.classes.length,
      timeouts,
      errors,
      max_ms: maxMs,
      superlinear_warnings: warnings,
      classes: results
    });
  }
  return rows;
}

export async function runScalingControls() {
  const rows = [];
  for (const pipeline of engines) {
    const samples = [];
    for (const scale of ['small', 'large'] as const) {
      const markdown = notes(control[scale]);
      const input = { scale, sections: control[scale], sha256: sha256(markdown) };
      try {
        const { ms } = await withWorker(pipeline, async render => {
          await render(notes(1));
          return render(markdown);
        });
        samples.push({ ...input, status: 'passed', ms });
      } catch (error) {
        samples.push({ ...input, status: error instanceof DeadlineError ? 'timeout' : 'error', ms: null });
      }
    }
    const [small, large] = samples.map(s => s.ms);
    const ratio = large !== null && small ? large / small : null;
    const passed = samples.filter(s => s.status === 'passed');
    rows.push({ pipeline, samples, passed: passed.length, total: samples.length,
      timeouts: samples.filter(s => s.status === 'timeout').length,
      errors: samples.filter(s => s.status === 'error').length,
      max_ms: passed.length ? Math.max(...passed.map(s => s.ms!)) : null,
      scaling_ratio: ratio, superlinear_warning: ratio !== null && large !== null ? large > 20 && ratio > 25 : null });
  }
  return rows;
}
