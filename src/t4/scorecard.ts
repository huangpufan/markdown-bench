import { Ajv } from 'ajv';
import formats from 'ajv-formats';
import schema from '../../schemas/t4-receipt.schema.json' with { type: 'json' };
import type { runScalingControls } from './pathological.js';
import type { PerfRow } from './perf.js';
import type { runSecurity } from './security.js';
import type { runStreaming } from './streaming.js';

export interface T4Receipt {
  track: 'T4'; accepted: boolean; generated_at: string; node: string; cpu: string; platform: string;
  source_sha256: string; lock_sha256: string; corpus_sha256: string;
  pathological: { classes_tested: number; classes_planned: number; deadline_ms: number;
    ordinary_controls: Awaited<ReturnType<typeof runScalingControls>> };
  security: Awaited<ReturnType<typeof runSecurity>>;
  performance: PerfRow[];
  streaming: Awaited<ReturnType<typeof runStreaming>>;
}
const ajv = new Ajv({ strict: true, allErrors: true });
formats.default(ajv);
export const validateReceipt = ajv.compile<T4Receipt>(schema);

export function leaderboard(r: T4Receipt) {
  const fmt = (n: number | null) => n === null ? '—' : n.toFixed(2);
  const lines = ['# T4 results', '', '**Acceptance withheld.** Pathological classes evaluated: 0/16. XSS vectors evaluated: 0/28 per pipeline. Throughput has no security-qualified winner.', '',
    '## Ordinary scaling controls', '', '| Pipeline | Completed | Timeouts | Errors | Max ms | Large/small | Scaling warning |',
    '| --- | ---: | ---: | ---: | ---: | ---: | --- |'];
  for (const s of r.pathological.ordinary_controls) lines.push(
    `| ${s.pipeline} | ${s.passed}/${s.total} | ${s.timeouts} | ${s.errors} | ${fmt(s.max_ms)} | ${fmt(s.scaling_ratio)} | ${s.superlinear_warning ?? '—'} |`);
  lines.push('', '## HTML preservation and security gate', '', '| Pipeline | Controls preserved | XSS blocked rate | Gate |',
    '| --- | ---: | --- | --- |');
  for (const s of r.security) lines.push(
    `| ${s.pipeline} | ${s.controls.filter(c => c.preserved).length}/6 | Unmeasured | ${s.security_gate_pass} |`);
  lines.push('', '## Throughput', '', '| Pipeline | Gate | Document | Bytes | Median ms | p95 ms | MB/s | Heap change KiB |',
    '| --- | --- | --- | ---: | ---: | ---: | ---: | ---: |');
  for (const p of r.performance) lines.push(
    `| ${p.pipeline} | ${p.security_gate_pass} | ${p.size} | ${p.bytes} | ${fmt(p.median_ms)} | ${fmt(p.p95_ms)} | ${fmt(p.throughput_mb_s)} | ${fmt(p.heap_delta_kb)} |`);
  lines.push('', '## Streaming replay', '', '| Pipeline | Trace | Chunks rendered | Final match | Code leaks / observed | Monotonic ratio | p95 ms | Sum ms |',
    '| --- | --- | ---: | --- | ---: | ---: | ---: | ---: |');
  for (const s of r.streaming) lines.push(
    `| ${s.arm} | ${s.trace} | ${s.observed}/${s.chunks} | ${s.final_semantic_match} | ${s.unclosed_code_leaks}/${s.unclosed_code_samples} | ${fmt(s.monotonic_text_ratio)} | ${fmt(s.chunk_p95_ms)} | ${fmt(s.total_stream_ms)} |`);
  return lines.join('\n') + '\n';
}
