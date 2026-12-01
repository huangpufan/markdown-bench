import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { t3, walkEditor } from '../src/coverage/fsm-t3.js';
import { adapters, buildReceipt, digest, dimensions, failures, launchBrowser, readCases, runCase, startServer,
  validateCase, validateReceipt, verifyAccepted, type Observation, type Outcome, type Receipt } from '../src/t3/index.js';

const cases = readCases();
const sample: Observation = { markdown: '', errors: [], compositions: [], scrollDelta: null, safe: true, overflow: 0, targetVisible: false };

it('pins all six dimensions and rejects malformed actions and unknown fields', () => {
  expect(dimensions.map(d => cases.filter(c => c.dimension === d).length)).toEqual([27, 12, 4, 8, 6, 4]);
  expect(new Set(cases.map(c => c.id)).size).toBe(61);
  expect(validateCase({ ...cases[0], privateHook: true })).toBe(false);
  expect(validateCase({ ...cases[0], steps: [{ op: 'type' }] })).toBe(false);
  for (const step of [{ op: 'resize', width: 0, height: 720 }, { op: 'resize', width: 360 },
    { op: 'resize', width: 360, height: 720, privateHook: true },
    { op: 'anchor', needle: 'x', position: 'end', target: 'emptyCell' },
    { op: 'click', needle: 'x', position: 'end', target: 'arbitrarySelector' }]) {
    expect(validateCase({ ...cases[0], steps: [step] })).toBe(false);
  }
  expect(validateCase({ ...cases[0], assertions: [{ kind: 'safe', value: 'unused' }] })).toBe(false);
  for (const c of cases) {
    expect(validateCase(c), c.id).toBe(true);
    expect(c.id.startsWith('t3:' + c.dimension.toLowerCase() + ':')).toBe(true);
    for (const a of c.assertions) {
      const at = a.at ?? c.steps.length;
      expect(at).toBeLessThanOrEqual(c.steps.length);
      if (a.kind === 'same') expect(Number(a.value)).toBeLessThan(at);
    }
  }
});

it('rejects an unchanged document with clean diagnostics in every scenario', () => {
  for (const c of cases) {
    const unchanged = c.steps.map(() => ({ ...sample, markdown: c.initial_markdown }));
    expect(failures(c, unchanged), c.id).not.toEqual([]);
  }
});

it('covers every frozen T3 transition in its own dimension', () => {
  const routes = cases.map(walkEditor);
  for (const edge of t3) {
    expect(routes.some(c => edge.category.startsWith(c.dimension + '_') && edge.matches(c)), edge.id).toBe(true);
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

it('requires the edited quantity in the correct table cell before and after reopen', () => {
  const c = cases.find(c => c.id.endsWith('table-cell-edit-reopen'))!;
  const expected = c.initial_markdown.replace('Pear | 1', 'Pear | 17');
  const padded = expected.replace('Pear | 17', 'Pear   | 17  ');
  const trace = (saved: string, reopened: string) =>
    [c.initial_markdown, saved, reopened].map(markdown => ({ ...sample, markdown }));
  expect(failures(c, trace(padded, padded))).toEqual([]);
  for (const wrong of [c.initial_markdown, expected.replace('Pear | 17', '17 | Pear'), 'Fruit Qty Pear 17 Lime 3']) {
    expect(failures(c, trace(wrong, wrong))).toHaveLength(2);
    expect(failures(c, trace(wrong, padded))).not.toEqual([]);
    expect(failures(c, trace(padded, wrong))).not.toEqual([]);
  }
});

it.each(adapters)('replays the published $profile.adapter_id observations against their corpus', adapter => {
  const receipt: Receipt = JSON.parse(readFileSync('results/t3/' + adapter.profile.adapter_id + '.receipt.json', 'utf8'));
  expect(receipt.adapter).toEqual(adapter.profile);
  expect(validateReceipt(receipt)).toBe(true);
  const published = receipt.corpus_digest_sha256 === '505510debbea47648b3b45b4a759c8cfb091d635ce4f5b7bd08a708251d282fd'
    ? cases.slice(0, 28) : cases;
  expect(digest(published)).toBe(receipt.corpus_digest_sha256);
  expect(verifyAccepted(receipt)).toBe(published === cases);
  expect(receipt.summary).toMatchObject({ total: published.length, executed: published.length, skipped: 0, timed_out: 0, errored: 0 });
  expect(receipt.outcomes.map(o => o.case_id)).toEqual(published.map(c => c.id));
  for (const [i, row] of receipt.outcomes.entries()) {
    expect(row.observations).toHaveLength(published[i].steps.length);
    const detail = failures(published[i], row.observations);
    expect(row.detail).toEqual(detail);
    expect(row.status).toBe(detail.length ? 'failed' : 'passed');
  }
});

it('rejects missing or manipulated observations against the current digest', () => {
  const profile = adapters[0].profile;
  const outcomes: Outcome[] = cases.map(c => {
    const observations = c.steps.map(() => ({ ...sample, markdown: c.initial_markdown }));
    return { case_id: c.id, status: 'failed', detail: failures(c, observations), observations };
  });
  const issue = (rows: Outcome[]) => buildReceipt(cases, profile, 'test', rows);
  const receipt = issue(outcomes);
  expect(verifyAccepted(receipt)).toBe(true);
  expect(validateReceipt({ ...receipt, extra: true })).toBe(false);
  expect(verifyAccepted({ ...receipt, summary: { ...receipt.summary, passed: receipt.summary.passed + 1 } })).toBe(false);

  expect(issue(outcomes.slice(1)).accepted).toBe(false);
  expect(issue([...outcomes, outcomes[0]]).accepted).toBe(false);
  expect(issue([...outcomes, { ...outcomes[0], case_id: 't3:d1:alien' }]).accepted).toBe(false);
  for (const status of ['errored', 'skipped', 'timed_out'] as const)
    expect(issue([{ ...outcomes[0], status }, ...outcomes.slice(1)]).accepted).toBe(false);
  const reversed = outcomes[0].status === 'passed' ? 'failed' : 'passed';
  expect(issue([{ ...outcomes[0], status: reversed }, ...outcomes.slice(1)]).accepted).toBe(false);
  expect(issue([{ ...outcomes[0], observations: [] }, ...outcomes.slice(1)]).accepted).toBe(false);
  expect(buildReceipt(cases.slice(1), profile, 'test', outcomes.slice(1)).accepted).toBe(false);
});

describe('real headless Chromium', () => {
  it('physically edits a table and detaches the old root on reopen in every registered editor', async () => {
    const server = await startServer();
    try {
      const browser = await launchBrowser();
      try {
        const table = cases.find(c => c.id.endsWith('table-cell-edit-reopen'))!;
        for (const adapter of adapters) {
          const outcome = await runCase(browser, server.url, adapter, table);
          expect(outcome.observations, adapter.profile.name).toHaveLength(table.steps.length);
          const detail = failures(table, outcome.observations);
          expect(outcome.status).toBe(detail.length ? 'failed' : 'passed');
          expect(outcome.detail).toEqual(detail);

          const page = await browser.newPage();
          try {
            await page.goto(server.url + '/' + adapter.page);
            await page.waitForFunction(() => window.__MB_T3__?.ready);
            const probe = 'saved-' + crypto.randomUUID();
            const result = await page.evaluate(async probe => {
              const bridge = window.__MB_T3__;
              await bridge.load(probe);
              const original = document.querySelector(bridge.getEditorRootSelector());
              const saved = await bridge.exportMarkdown();
              await bridge.reopen(saved);
              const successor = document.querySelector(bridge.getEditorRootSelector());
              return { detached: original?.isConnected === false, mounted: successor?.isConnected,
                saved, reopened: await bridge.exportMarkdown() };
            }, probe);
            expect(result).toMatchObject({ detached: true, mounted: true, reopened: result.saved });
            expect(result.saved).toContain(probe);
          } finally { await page.close(); }
        }
      } finally { await browser.close(); }
    } finally { await server.close(); }
  }, 60_000);
});
