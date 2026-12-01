import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { expect, it } from 'vitest';
import { createStdioAdapter } from '../src/core/stdio-bridge.js';
import { runBenchmark } from '../src/core/runner.js';
import { corpusDigest } from '../src/core/digest.js';
import { profile, sample } from './helpers.js';

const python = `
import json, os, sys, time
for line in sys.stdin:
    r = json.loads(line)
    with open(sys.argv[1], 'a') as f:
        print(json.dumps([os.getpid(), r['id'], r['options']['action']]), file=f)
    if r['options']['action'] == 'hang':
        time.sleep(60)
    reply = {'id': r['id'], 'output': '<p>' + r['input']['markdown'] + '</p>'}
    if r['options']['action'] == 'wrong-id':
        reply['id'] += 1
    print(json.dumps(reply), flush=True)
`;

it('accepts a sequential Python engine and reaps a timed-out process before recovery', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'markdown-bench-'));
  try {
    const log = join(dir, 'calls');
    const engine = createStdioAdapter('python3', ['-u', '-c', python, log]);
    const run = (actions: string[]) => {
      const cases = actions.map((action, i) => ({ ...sample, id: String(i), dedup_key: String(i),
        input: { markdown: 'tide\n🌊' }, expected: { html: '<p>tide\n🌊</p>' }, options: { action } }));
      return runBenchmark(cases, profile, engine, { corpus_digest: corpusDigest(cases), timeout_ms: 750 });
    };
    const good = await run(['ok', 'ok']);
    expect(good.accepted).toBe(true);
    expect(good.summary.overall.passed_strict).toBe(2);
    const recovery = await run(['hang', 'wrong-id', 'ok']);
    expect(recovery.accepted).toBe(false);
    expect(recovery.summary.overall).toMatchObject({ executed: 3, timed_out: 1, errored: 1, passed_strict: 1 });
    expect(recovery.failures[1].reason).toContain('matching stdio response');
    const calls = readFileSync(log, 'utf8').trim().split('\n').map(line => JSON.parse(line));
    expect(calls.map(([, id, action]) => [id, action])).toEqual([[1, 'ok'], [2, 'ok'], [1, 'hang'], [1, 'wrong-id'], [1, 'ok']]);
    expect(new Set(calls.map(([pid]) => pid)).size).toBe(4);
    for (const [pid] of calls) expect(() => process.kill(pid, 0)).toThrow(/ESRCH/);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
