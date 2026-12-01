import { parseFragment } from 'parse5';
import { normalizeHtml } from '../core/html-normalizer.js';
import traces from '../../corpora/clean-room/t4-streaming-traces.json' with { type: 'json' };
import { withWorker } from './pathological.js';
import { elements, visibleText } from './security.js';
import { percentile, streamArms } from './types.js';

export const chunkSize = 24;
type Sample = { ms: number; html: string };

function openBody(prefix: string) {
  let fence = '', bodyStart = 0;
  for (const match of prefix.matchAll(/^ {0,3}(`{3,}|~{3,})([^\n]*)(?:\n|$)/gm)) {
    const [, marker, info] = match;
    if (fence) {
      if (marker.startsWith(fence) && !info.trim()) fence = '';
    } else if (!(marker[0] === '`' && info.includes('`'))) {
      fence = marker;
      bodyStart = match.index + match[0].length;
    }
  }
  return fence ? prefix.slice(bodyStart) : '';
}

// Count only markup already present in the preceding prefix that became hidden in this step.
function collapseAllowance(prefix: string, previousEnd: number) {
  let allowance = 0;
  for (const match of prefix.matchAll(/(?<!\\)(?:(\*\*|__|\*|_|`)(?!\s)[^*_\x60\n]+?(?<!\s)\1|\[[^\]\n]+\]\([^()\s]+\))/g)) {
    const end = match.index + match[0].length;
    if (end <= previousEnd || match.index >= previousEnd) continue;
    if (match[1]) {
      const width = match[1].length;
      allowance += Math.min(width, previousEnd - match.index) + Math.max(0, previousEnd - (end - width));
    } else {
      const bracket = match.index + match[0].indexOf(']');
      allowance += 1 + Array.from(prefix.slice(bracket, previousEnd)).length;
    }
  }
  return allowance;
}

export async function replay(markdown: string, render: (prefix: string, oneShot?: boolean) => Promise<Sample>) {
  const chars = Array.from(markdown);
  const chunks = Math.ceil(chars.length / chunkSize);
  const reference = normalizeHtml((await render(markdown, true)).html);
  let previousLength = 0, previousEnd = 0, monotonic = 0, fenceSamples = 0, leaks = 0;
  let finalMatch = false;
  const times: number[] = [];
  const errors: { chunk: number; message: string }[] = [];
  let prefix = '';
  for (let i = 0; i < chars.length; i += chunkSize) {
    prefix += chars.slice(i, i + chunkSize).join('');
    try {
      const { html, ms } = await render(prefix);
      times.push(ms);
      const dom = parseFragment(html);
      const length = Array.from(visibleText(dom).replace(/\s+/gu, ' ').trim()).length;
      if (i && length + collapseAllowance(prefix, previousEnd) >= previousLength) monotonic++;
      previousLength = length;
      previousEnd = prefix.length;
      const body = openBody(prefix);
      if (body.trim()) {
        fenceSamples++;
        const code = elements(dom).filter(el => el.tagName === 'code' && el.parentNode?.nodeName === 'pre').at(-1);
        if (!code || !visibleText(code).startsWith(body.trimEnd())) leaks++;
      }
      if (i + chunkSize >= chars.length) finalMatch = normalizeHtml(html) === reference && reference.length > 0;
    } catch (error) {
      errors.push({ chunk: i / chunkSize + 1, message: String(error) });
      break; // A worker with an outstanding request cannot accept a successor safely.
    }
  }
  return { chunks, observed: times.length, errors, zero_intermediate_errors: times.length === chunks,
    final_semantic_match: finalMatch, unclosed_code_samples: fenceSamples, unclosed_code_leaks: leaks,
    unclosed_code_leak_rate: fenceSamples ? leaks / fenceSamples : null,
    monotonic_text_ratio: times.length > 1 ? monotonic / (times.length - 1) : null,
    chunk_p95_ms: times.length ? percentile(times, 0.95) : null,
    total_stream_ms: times.reduce((sum, ms) => sum + ms, 0) };
}

export async function runStreaming() {
  const rows = [];
  for (const arm of streamArms) {
    for (const trace of traces.traces) {
      const result = await withWorker(arm, render => replay(trace.markdown, render));
      rows.push({ arm, trace: trace.id, chunk_chars: chunkSize, ...result });
    }
  }
  return rows;
}
