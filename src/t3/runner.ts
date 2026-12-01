import { chromium, errors, type Browser, type CDPSession, type Page } from 'playwright';
import { existsSync, readdirSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';
import type { T3Adapter } from '../../adapters/t3/registry.js';
import type { Observation, Outcome, Step, T3Case } from './types.js';
import { failures } from './oracle.js';

export function findChromiumExecutable() {
  const preferred = chromium.executablePath();
  if (existsSync(preferred)) return preferred;
  const cache = process.env.PLAYWRIGHT_BROWSERS_PATH || join(homedir(), '.cache/ms-playwright');
  const dirs = readdirSync(cache).filter(d => /^chromium(?:_headless_shell)?-\d+$/.test(d))
    .sort((a,b) => Number(b.split('-')[1]) - Number(a.split('-')[1]));
  for (const dir of dirs) {
    for (const file of ['chrome-headless-shell-linux64/chrome-headless-shell', 'chrome-linux/headless_shell',
      'chrome-linux64/chrome', 'chrome-linux/chrome']) {
      const path = join(cache, dir, file);
      if (existsSync(path)) return path;
    }
  }
  throw Error('No cached Chromium executable in ' + cache);
}
export async function launchBrowser() {
  const options = { headless: true, proxy: undefined, args: ['--no-proxy-server'],
    env: { ...process.env, NO_PROXY: '127.0.0.1,localhost' } };
  try { return await chromium.launch(options); }
  catch (err) {
    if (!String(err).includes("Executable doesn't exist")) throw err;
    return chromium.launch({ ...options, executablePath: findChromiumExecutable() });
  }
}

interface Anchor { selector: string; needle: string; top: number }
async function clickPoint(page: Page, step: Extract<Step, { op: 'click' | 'anchor' }>) {
  return page.evaluate(async s => {
    if (s.op === 'click' && s.target) {
      const root = document.querySelector(window.__MB_T3__.getEditorRootSelector())!;
      const selectors = {
        checkbox: 'input[type="checkbox"], [role="checkbox"], li[data-checked]',
        emptyCell: 'td, th',
        emptyCode: 'pre code, pre:not(:has(code)), code[data-language]'
      };
      const match = [...root.querySelectorAll<HTMLElement>(selectors[s.target])].find(el =>
        el.checkVisibility() && (s.target === 'checkbox' || !(el.textContent ?? '').trim()));
      if (match) {
        const input = s.target === 'checkbox' && match.querySelector<HTMLInputElement>('input[type="checkbox"]');
        const element = input && input.checkVisibility() ? input : match;
        element.scrollIntoView({ block: 'center', inline: 'nearest' });
        await new Promise(requestAnimationFrame);
        let box = element.getBoundingClientRect();
        const pre = element.closest('pre');
        if ((!box.width || !box.height) && pre) {
          box = pre.getBoundingClientRect();
        }
        // A checklist rendered as a list item places the control at its leading edge.
        const x = s.target === 'checkbox' && element.matches('li')
          ? (getComputedStyle(element).direction === 'rtl' ? box.right - 1 : box.left + 1)
          : box.left + box.width / 2;
        return { x, y: box.top + box.height / 2 };
      }
    }
    return window.__MB_T3__.focusText(s.needle, s.position);
  }, step);
}
async function act(page: Page, cdp: CDPSession, step: Step): Promise<Anchor | undefined> {
  switch (step.op) {
    case 'anchor':
    case 'click': {
      const point = await clickPoint(page, step);
      const anchor = step.op === 'anchor' ? await page.evaluate(needle => {
        const selector = window.__MB_T3__.getScrollContainerSelector();
        return { selector, top: document.querySelector(selector)!.scrollTop, needle };
      }, step.needle) : undefined;
      await page.mouse.click(point.x, point.y);
      return anchor;
    }
    case 'resize':
      await page.setViewportSize({ width: step.width, height: step.height });
      break; // observe() waits for the next animation frame.
    case 'type': await page.keyboard.type(step.text); break;
    case 'press': await page.keyboard.press(step.text); break;
    case 'paste':
      await page.evaluate(text => navigator.clipboard.writeText(text), step.text);
      await page.keyboard.press('Control+v');
      break;
    case 'compose':
    case 'ime': {
      const text = step.op === 'ime' ? step.composing : step.text;
      await cdp.send('Input.imeSetComposition', { text, selectionStart: text.length, selectionEnd: text.length });
      if (step.op === 'ime') await cdp.send('Input.insertText', { text: step.commit });
      break;
    }
    case 'reopen': {
      const saved = await page.evaluate(() => window.__MB_T3__.exportMarkdown());
      await page.evaluate(md => window.__MB_T3__.reopen(md), saved);
      break;
    }
    case 'blur': await page.mouse.click(2, 2); break;
    case 'export': break; // The mandatory post-step observation performs the export.
  }
}

async function observe(page: Page, anchor: Anchor | undefined, diagnostics: string[]): Promise<Observation> {
  const snapshot = await page.evaluate(async anchor => {
    await new Promise(requestAnimationFrame);
    const markdown = await window.__MB_T3__.exportMarkdown();
    const compositions = JSON.parse(document.documentElement.dataset.compositions ?? '[]') as string[];
    const root = document.querySelector(window.__MB_T3__.getEditorRootSelector())!;
    let targetVisible = false;
    let scrollDelta = null;
    if (anchor) {
      const scroller = document.querySelector(anchor.selector)!;
      const box = scroller.getBoundingClientRect();
      scrollDelta = Math.abs(scroller.scrollTop - anchor.top);
      if (root instanceof HTMLTextAreaElement && root.wrap === 'off') {
        const index = root.value.indexOf(anchor.needle);
        const style = getComputedStyle(root);
        const line = root.value.slice(0, index).split('\n').length - 0.5;
        const y = box.top + root.clientTop + parseFloat(style.paddingTop) +
          line * parseFloat(style.lineHeight) - root.scrollTop;
        targetVisible = index >= 0 && y >= Math.max(0, box.top) && y <= Math.min(innerHeight, box.bottom);
      } else {
        const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
        while (walker.nextNode()) {
          const text = walker.currentNode;
          const offset = text.textContent?.indexOf(anchor.needle) ?? -1;
          if (offset < 0) continue;
          const range = document.createRange();
          range.setStart(text, offset);
          range.setEnd(text, offset + anchor.needle.length);
          const rect = range.getBoundingClientRect();
          targetVisible = rect.top >= Math.max(0, box.top) && rect.bottom <= Math.min(innerHeight, box.bottom);
          if (targetVisible) break;
        }
        if (!targetVisible) {
          targetVisible = [...root.querySelectorAll('textarea')].some(field => {
            if (!field.value.includes(anchor.needle) || !field.checkVisibility({ opacityProperty: true, visibilityProperty: true })) return false;
            const rect = field.getBoundingClientRect();
            return Math.max(0, box.top, rect.top) < Math.min(innerHeight, box.bottom, rect.bottom) &&
              Math.max(0, box.left, rect.left) < Math.min(innerWidth, box.right, rect.right);
          });
        }
      }
    }
    return { markdown, compositions, overflow: Math.max(0, document.documentElement.scrollWidth - innerWidth,
      document.body.scrollWidth - innerWidth), targetVisible, scrollDelta, safe: window.__XSS_PWNED__ === undefined };
  }, anchor ?? null);
  return { ...snapshot, errors: [...diagnostics] };
}

export async function runCase(browser: Browser, url: string, adapter: T3Adapter, c: T3Case,
  timeoutMs = 15000): Promise<Outcome> {
  const context = await browser.newContext({ viewport: c.viewport ?? { width: 960, height: 720 },
    permissions: ['clipboard-read', 'clipboard-write'] });
  const observations: Observation[] = [];
  const diagnostics: string[] = [];
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    const execute = async (): Promise<Outcome> => {
      const page = await context.newPage();
      page.on('pageerror', e => diagnostics.push(e.message));
      page.on('console', m => { if (m.type() === 'error') diagnostics.push(m.text()); });
      await page.goto(url + '/' + adapter.page);
      await page.waitForFunction(() => window.__MB_T3__?.ready);
      await page.evaluate(md => window.__MB_T3__.load(md), c.initial_markdown);
      await page.evaluate(() => {
        const compositions: string[] = [];
        document.addEventListener('compositionupdate', event => {
          compositions.push(event.data);
          document.documentElement.dataset.compositions = JSON.stringify(compositions);
        }, true);
      });
      const cdp = await context.newCDPSession(page);
      let anchor: Anchor | undefined;
      for (const step of c.steps) {
        anchor = await act(page, cdp, step) ?? anchor;
        observations.push(await observe(page, anchor, diagnostics));
      }
      const detail = failures(c, observations);
      return { case_id: c.id, status: detail.length ? 'failed' : 'passed', observations, detail };
    };
    const deadline = new Promise<never>((_, reject) => {
      timer = setTimeout(() => reject(new errors.TimeoutError('Case deadline exceeded')), timeoutMs);
    });
    return await Promise.race([execute(), deadline]);
  } catch (e) {
    return { case_id: c.id, status: e instanceof errors.TimeoutError ? 'timed_out' : 'errored',
      detail: [String(e)], observations };
  } finally { clearTimeout(timer); await context.close(); }
}
