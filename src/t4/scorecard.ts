import { Ajv } from 'ajv';
import formats from 'ajv-formats';
import schema from '../../schemas/t4-receipt.schema.json' with { type: 'json' };
import type { runPathologicalClasses, runScalingControls } from './pathological.js';
import type { PerfRow } from './perf.js';
import type { runSecurity } from './security.js';
import type { runStreaming } from './streaming.js';

export interface T4Receipt {
  track: 'T4'; accepted: boolean; generated_at: string; node: string; cpu: string; platform: string;
  source_sha256: string; lock_sha256: string; corpus_sha256: string;
  jotmori_source_sha256?: string;
  pathological: { classes_tested: number; classes_planned: number; deadline_ms: number;
    ordinary_controls: Awaited<ReturnType<typeof runScalingControls>>;
    stress_engines: Awaited<ReturnType<typeof runPathologicalClasses>> };
  security: Awaited<ReturnType<typeof runSecurity>>;
  performance: PerfRow[];
  streaming: Awaited<ReturnType<typeof runStreaming>>;
}
const ajv = new Ajv({ strict: true, allErrors: true });
formats.default(ajv);
export const validateReceipt = ajv.compile<T4Receipt>(schema);

export function leaderboard(r: T4Receipt) {
  const fmt = (n: number | null) => n === null ? '—' : n.toFixed(2);
  const pct = (n: number | null) => n === null ? '—' : (100 * n).toFixed(2) + '%';
  const statusLine = r.accepted
    ? `**Accepted.** Pathological classes evaluated: ${r.pathological.classes_tested}/${r.pathological.classes_planned}. Sanitization vectors evaluated: ${r.security[0].xss_tested}/${r.security[0].xss_required} per pipeline.`
    : `**Acceptance withheld.** Pathological classes evaluated: ${r.pathological.classes_tested}/${r.pathological.classes_planned}.`;
  const lines = ['# T4 results', '', statusLine, '',
    '## T4.1 Pathological & algorithmic complexity resilience (500 ms deadline)', '',
    '| Pipeline | Passed | Timeouts | Errors | Max large ms | Superlinear warnings |',
    '| --- | ---: | ---: | ---: | ---: | --- |'];
  for (const s of r.pathological.stress_engines) lines.push(
    `| ${s.pipeline} | ${s.passed}/${s.total} | ${s.timeouts} | ${s.errors} | ${fmt(s.max_ms)} | ${s.superlinear_warnings.length ? s.superlinear_warnings.join(', ') : 'none'} |`);
  lines.push('', `## T4.2 HTML sanitization security gate (${r.security[0].xss_required} vectors + ${r.security[0].controls.length} benign controls)`, '',
    '| Pipeline | Benign preserved | Vectors blocked | Security gate |',
    '| --- | ---: | ---: | --- |');
  for (const s of r.security) {
    const blocked = s.xss_blocked_rate === null ? 'Unmeasured' : `${Math.round(s.xss_blocked_rate * s.xss_tested)}/${s.xss_tested} (${pct(s.xss_blocked_rate)})`;
    lines.push(`| ${s.pipeline} | ${s.controls.filter(c => c.preserved).length}/${s.controls.length} | ${blocked} | ${s.security_gate_pass} |`);
  }
  lines.push('', '## T4.3 Throughput & V8 heap change (paired with security gate)', '',
    '| Pipeline | Security gate | Document | Bytes | Median ms | p95 ms | MB/s | Heap change KiB |',
    '| --- | --- | --- | ---: | ---: | ---: | ---: | ---: |');
  for (const p of r.performance) lines.push(
    `| ${p.pipeline} | ${p.security_gate_pass} | ${p.size} | ${p.bytes} | ${fmt(p.median_ms)} | ${fmt(p.p95_ms)} | ${fmt(p.throughput_mb_s)} | ${fmt(p.heap_delta_kb)} |`);
  lines.push('', '## T4.4 LLM streaming replay (24-char deterministic chunks)', '',
    '| Pipeline | Trace | Chunks rendered | Final match | Code leaks / observed | Monotonic ratio | p95 ms | Sum ms |',
    '| --- | --- | ---: | --- | ---: | ---: | ---: | ---: |');
  for (const s of r.streaming) lines.push(
    `| ${s.arm} | ${s.trace} | ${s.observed}/${s.chunks} | ${s.final_semantic_match} | ${s.unclosed_code_leaks}/${s.unclosed_code_samples} | ${fmt(s.monotonic_text_ratio)} | ${fmt(s.chunk_p95_ms)} | ${fmt(s.total_stream_ms)} |`);
  return lines.join('\n') + '\n';
}
