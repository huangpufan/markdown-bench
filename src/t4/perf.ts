import { execFileSync } from 'node:child_process';
import { closeSync, mkdtempSync, openSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { setImmediate } from 'node:timers/promises';
import { fileURLToPath } from 'node:url';
import { sha256 } from '../core/digest.js';
import { renderer } from './index.js';
import { engines, percentile, production } from './types.js';
import type { DocumentSize, Gate, Pipeline, Render } from './types.js';

const plan = {
  small: { title: 'Survey logger README', bytes: 4 * 1024, warmup: 5, iterations: 30 },
  medium: { title: 'RFC: Field data exchange', bytes: 64 * 1024, warmup: 3, iterations: 15 },
  large: { title: 'Field telemetry specification', bytes: 512 * 1024, warmup: 1, iterations: 5 }
};

export function documentFor(size: DocumentSize) {
  const { title, bytes } = plan[size];
  const topics = ['Compass alignment', 'Range sampling', 'Clock calibration', 'Route planning'];
  const paragraphs = [
    'Record the previous reading alongside the new reading so reviewers can trace a correction back to the survey log.',
    'Include the station identifier in every export. A second crew should be able to resume sampling from the last confirmed point.',
    'Review the calibration log before departure. Carry a paper copy of the station map when the next ridge has limited coverage.'
  ];
  let seed = 20261201;
  function pick<T>(values: T[]) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return values[Math.floor(seed / 2 ** 32 * values.length)];
  }
  let markdown = '# ' + title + '\n\n';
  let section = 0;
  // All source fragments are ASCII. Append whole sections to keep the last construct intact.
  while (markdown.length < bytes) {
    section++;
    const topic = pick(topics);
    markdown += [
      `## ${section}. ${topic}`, '', pick(paragraphs), '',
      '- Install the `logger` tool.', '  - Check the **station ID** against the field card.',
      `- Consult the [station map](https://example.org/stations/${section}).`, '',
      '| Station | Sample |', '| --- | ---: |', `| Ridge ${section} | ${seed % 120} |`, ''
    ].join('\n') + '\n';
    if (size !== 'small') markdown += [
      '> Keep the uncorrected reading in the field notebook.', '', '```ts',
      `const station = { id: ${section}, sample: ${seed % 120} };`, '```', '', pick(paragraphs), '', ''
    ].join('\n');
  }
  return markdown;
}

export async function measure(render: Render, markdown: string, warmup: number, iterations: number) {
  if (!global.gc) throw new Error('Heap measurement requires --expose-gc');
  async function once() {
    const start = performance.now();
    const html = await render(markdown);
    const elapsed = performance.now() - start;
    if (!html.trim()) throw new Error('Empty performance render');
    return elapsed;
  }
  for (let i = 0; i < warmup; i++) await once();
  await setImmediate();
  global.gc();
  const baseline = process.memoryUsage().heapUsed;
  const samples_ms: number[] = [];
  for (let i = 0; i < iterations; i++) samples_ms.push(await once());
  await setImmediate();
  global.gc();
  const heap_delta_kb = (process.memoryUsage().heapUsed - baseline) / 1024;
  const ordered = [...samples_ms].sort((a, b) => a - b);
  const median_ms = (ordered[Math.floor((ordered.length - 1) / 2)] + ordered[Math.floor(ordered.length / 2)]) / 2;
  const bytes = Buffer.byteLength(markdown);
  return { bytes, sha256: sha256(markdown), warmup, iterations, samples_ms, median_ms,
    p95_ms: percentile(samples_ms, 0.95), throughput_mb_s: bytes / median_ms / 1000, heap_delta_kb };
}

async function measureSize(id: Pipeline, size: DocumentSize) {
  const { warmup, iterations } = plan[size];
  return { pipeline: id, size, ...await measure(await renderer(id), documentFor(size), warmup, iterations) };
}
export type PerfRow = Awaited<ReturnType<typeof measureSize>> & { security_gate_pass: Gate };

const file = fileURLToPath(import.meta.url);
if (process.argv[1] === file && process.argv[2] === 'sample') {
  const result = await measureSize(process.argv[3] as Pipeline, process.argv[4] as DocumentSize);
  process.stdout.write(JSON.stringify(result));
}

export function isolatedPerfSample(pipeline: Pipeline, size: DocumentSize): Awaited<ReturnType<typeof measureSize>> {
  // The runner measures one child at a time. A regular file also works on hosts
  // that disallow the socket pairs used for child_process output pipes.
  const dir = mkdtempSync(join(tmpdir(), 't4-perf-'));
  try {
    const path = join(dir, 'sample.json');
    const fd = openSync(path, 'wx');
    try {
      execFileSync(process.execPath, ['--expose-gc', '--import', 'tsx', file, 'sample', pipeline, size],
        { stdio: ['ignore', fd, 'inherit'] });
    } finally { closeSync(fd); }
    const row = JSON.parse(readFileSync(path, 'utf8'));
    if (row.pipeline !== pipeline || row.size !== size) throw new Error('Performance subprocess mismatch');
    return row;
  } finally { rmSync(dir, { recursive: true, force: true }); }
}

export async function runPerf(gates: Map<Pipeline, Gate>) {
  const rows: PerfRow[] = [];
  for (const pipeline of [...engines, ...production]) {
    const gate = gates.get(pipeline);
    if (!gate) throw new Error(`Missing gate for ${pipeline}`);
    for (const size of Object.keys(plan) as DocumentSize[]) {
      rows.push({ ...isolatedPerfSample(pipeline, size), security_gate_pass: gate });
    }
    console.log(`Throughput complete for ${pipeline}`);
  }
  return rows;
}
