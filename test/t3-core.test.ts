import { describe, expect, it } from 'vitest';
import { adapters, buildReceipt, dimensions, failures, launchBrowser, readCases, runCase, startServer,
  validateCase, validateReceipt, verifyAccepted, type Observation, type Outcome } from '../src/t3/index.js';

const cases = readCases();
const sample: Observation = { markdown: '', errors: [], compositions: [], scrollDelta: null, safe: true, overflow: 0, targetVisible: false };

it('pins all six dimensions and rejects malformed actions and unknown fields', () => {
  expect(dimensions.map(d => cases.filter(c => c.dimension === d).length)).toEqual([9, 6, 3, 5, 3, 2]);
  expect(new Set(cases.map(c => c.id)).size).toBe(28);
  expect(validateCase({ ...cases[0], privateHook: true })).toBe(false);
  expect(validateCase({ ...cases[0], steps: [{ op: 'type' }] })).toBe(false);
  expect(validateCase({ ...cases[0], assertions: [{ kind: 'safe', value: 'unused' }] })).toBe(false);
  for (const c of cases) {
    expect(c.id.startsWith('t3:' + c.dimension.toLowerCase() + ':')).toBe(true);
    for (const a of c.assertions) expect(a.at ?? c.steps.length).toBeLessThanOrEqual(c.steps.length);
  }
});

it('judges nesting, graphemes, window geometry and partial corruption independently', () => {
  const nested = cases.find(c => c.id.endsWith('ordered-tab-indent'))!;
  const rule = nested.assertions[0];
  const trace = (markdown: string) => Array.from({ length: 3 }, () => ({ ...sample, markdown }));
  const c = { ...nested, assertions: [rule] };
  expect(failures(c, trace('1. Parent\n  2. ChildX'))).toHaveLength(1);
  expect(failures(c, trace('1. Parent\n   1. ChildX'))).toEqual([]);
  const grapheme = cases.find(c => c.id.endsWith('zwj-emoji-backspace'))!;
  expect(failures(grapheme, trace('😀汉'))).toEqual([]);
  expect(failures(grapheme, trace('😀\ud800汉'))).toHaveLength(2);
  const unrelated = cases.find(c => c.id.endsWith('unrelated-source-preservation'))!;
  const changed = unrelated.initial_markdown.replace('Second entry.', 'Second record.').replace('Footer.', 'Gone');
  expect(failures(unrelated, trace(changed))).toHaveLength(1);
  const anchor = cases.find(c => c.id.endsWith('scroll-anchor-stability'))!;
  const observations = Array.from({ length: 4 }, () => ({ ...sample, scrollDelta: 4, targetVisible: true, markdown: 'Paragraph 48X' }));
  expect(failures(anchor, observations)).toEqual([]);
  observations[1].scrollDelta = 5;
  observations[2].targetVisible = false;
  expect(failures(anchor, observations)).toHaveLength(2);
});

describe('real headless Chromium', () => {
  it('runs every pinned case on both editors and detects incomplete or manipulated receipts', async () => {
    const server = await startServer();
    try {
      const browser = await launchBrowser();
      try {
        for (const adapter of adapters) {
          const outcomes: Outcome[] = [];
          for (const c of cases) outcomes.push(await runCase(browser, server.url, adapter, c));
          const issue = (rows: Outcome[]) => buildReceipt(cases, adapter.profile, browser.version(), rows);
          const receipt = issue(outcomes);
          expect(receipt.rejection_reasons).toEqual([]);
          expect(verifyAccepted(receipt)).toBe(true);
          expect(receipt.summary).toMatchObject({ total: 28, skipped: 0, timed_out: 0, errored: 0 });
          expect(receipt.per_dimension.D2.passed).toBe(6);
          expect(receipt.per_dimension.D6.passed).toBe(2);
          expect(outcomes.find(o => o.case_id.endsWith('inline-bold-toggle'))?.status).toBe('failed');
          expect(validateReceipt({ ...receipt, extra: true })).toBe(false);
          expect(verifyAccepted({ ...receipt, summary: { ...receipt.summary, passed: 28 } })).toBe(false);
          expect(issue(outcomes.slice(1)).accepted).toBe(false);
          expect(issue([...outcomes, outcomes[0]]).accepted).toBe(false);
          expect(issue([...outcomes, { ...outcomes[0], case_id: 't3:d1:alien' }]).accepted).toBe(false);
          for (const status of ['errored','skipped','timed_out'] as const)
            expect(issue([{ ...outcomes[0], status }, ...outcomes.slice(1)]).accepted).toBe(false);
          const fabricated = outcomes.map(o => ({ ...o, status: 'passed' as const, detail: [] }));
          expect(issue(fabricated).accepted).toBe(false);
          expect(issue([{ ...outcomes[0], observations: [] }, ...outcomes.slice(1)]).accepted).toBe(false);
          expect(buildReceipt(cases.slice(1), adapter.profile, browser.version(), outcomes.slice(1)).accepted).toBe(false);

          const page = await browser.newPage();
          try {
            await page.goto(server.url + '/' + adapter.page);
            await page.waitForFunction(() => window.__MB_T3__?.ready);
            const probe = 'saved-' + crypto.randomUUID();
            expect(await page.evaluate(async probe => {
              const bridge = window.__MB_T3__;
              await bridge.load(probe);
              const original = document.querySelector(bridge.getEditorRootSelector());
              const saved = await bridge.exportMarkdown();
              await bridge.reopen(saved);
              return { detached: original?.isConnected === false, markdown: await bridge.exportMarkdown() };
            }, probe)).toEqual({ detached: true, markdown: probe });
          } finally { await page.close(); }
        }
      } finally { await browser.close(); }
    } finally { await server.close(); }
  }, 120000);
});

