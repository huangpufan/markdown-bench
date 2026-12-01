import { MarkdownEditor } from '@jotmori/src/markdown.ts';
import { inlineRuns, visibleBoundary } from '@jotmori/src/editor/offsets.ts';
import { EditHistory, type EditorState } from '@jotmori/src/history.ts';
import baseCSS from '@jotmori/src/style.css?inline';
import additionsCSS from '@jotmori/src/styles/v2-additions.css?inline';
import chromeCSS from '@jotmori/src/editor/chrome.css?inline';
import type { T3BrowserBridge } from '../../../src/t3/types.js';

// The T3 mount owns #editor. Retarget the app's textarea selectors to its field.
const style = document.createElement('style');
style.textContent = [chromeCSS, baseCSS, additionsCSS].join('\n').replaceAll(/#editor(?![\w-])/g, '#jotmori-input');
document.head.append(style);

const host = document.querySelector<HTMLElement>('#editor')!;
let editor: MarkdownEditor;
let area: HTMLTextAreaElement;
let scroller: HTMLElement;

async function mount(markdown: string) {
  const input = document.createElement('textarea');
  input.id = 'jotmori-input';
  input.setAttribute('aria-label', 'Markdown');
  input.spellcheck = false;
  input.autocomplete = 'off';
  input.autocapitalize = 'off';
  // MarkdownEditor has no dispose method. All host listeners belong to this subtree.
  host.replaceChildren(input);
  const instance = new MarkdownEditor(input);
  const root = input.closest<HTMLElement>('.markdown-document')!;
  const history = new EditHistory();
  const read = (): EditorState => ({ text: instance.text, selection: instance.getSelection() });
  let state: EditorState = { text: markdown, selection: { start: 0, end: 0, direction: 'none' } };
  instance.set(markdown, state.selection);
  let before: EditorState | undefined;
  let composition: EditorState | undefined;

  function restore(redo: boolean) {
    if (composition || input.disabled) return;
    const next = redo ? history.redo(state) : history.undo(state);
    if (next) {
      instance.restoreHistory(next.text, next.selection);
      state = next;
      instance.focus(next.selection);
    }
  }
  input.addEventListener('beforeinput', event => {
    const { inputType } = event as InputEvent;
    if (inputType === 'historyUndo' || inputType === 'historyRedo') {
      event.preventDefault();
      restore(inputType === 'historyRedo');
    } else if (!composition) before = read();
  });
  input.addEventListener('input', event => {
    if (composition || (event as InputEvent).isComposing) return;
    const after = read();
    history.record(before ?? state, after, (event as InputEvent).inputType);
    state = after;
    before = undefined;
  });
  input.addEventListener('compositionstart', () => {
    composition = read();
    history.breakGroup();
  });
  input.addEventListener('compositionend', () => {
    const after = read();
    history.record(composition ?? state, after, 'composition');
    history.breakGroup();
    state = after;
    before = composition = undefined;
  });
  function rememberSelection() {
    if (!composition) state.selection = instance.getSelection();
  }
  input.addEventListener('select', rememberSelection);
  input.addEventListener('keyup', rememberSelection);
  input.addEventListener('pointerup', () => {
    history.breakGroup();
    rememberSelection();
  });
  root.addEventListener('keydown', event => {
    if (event.isComposing || composition) return;
    const key = event.key.toLowerCase();
    if ((event.ctrlKey || event.metaKey) && !event.altKey && (key === 'z' || key === 'y')) {
      event.preventDefault();
      restore(key === 'y' || event.shiftKey);
    }
    if (event.target === input && ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown',
      'Home', 'End', 'PageUp', 'PageDown'].includes(event.key)) history.breakGroup();
  });
  editor = instance;
  area = input;
  scroller = root;
  await new Promise(requestAnimationFrame);
}

function caretRect(node: Text, offset: number) {
  const range = document.createRange();
  range.setStart(node, offset);
  range.collapse(true);
  return range.getBoundingClientRect();
}

// A textarea's value isn't a DOM text node. Lay it out at the same width with
// its computed typography so Range accounts for wrapping, tabs and glyph shaping.
function fieldRect(offset: number) {
  const mirror = document.createElement('div');
  const css = getComputedStyle(area);
  for (const property of ['font-family', 'font-size', 'font-style', 'font-weight', 'line-height',
    'letter-spacing', 'word-spacing', 'tab-size', 'direction', 'text-align', 'text-indent',
    'white-space', 'overflow-wrap', 'word-break', 'padding']) {
    mirror.style.setProperty(property, css.getPropertyValue(property));
  }
  const box = area.getBoundingClientRect();
  Object.assign(mirror.style, { position: 'fixed', visibility: 'hidden', pointerEvents: 'none',
    boxSizing: 'border-box', width: area.clientWidth + 'px', left: box.left + area.clientLeft - area.scrollLeft + 'px',
    top: box.top + area.clientTop - area.scrollTop + 'px' });
  const node = document.createTextNode(area.value + '\u200b');
  mirror.append(node);
  document.body.append(mirror);
  try { return caretRect(node, offset); }
  finally { mirror.remove(); }
}

// Markup between editable leaves has no glyph. Resolve its source position to
// the nearest leaf using the ranges published by Jotmori's renderer.
function sourcePoint(needle: string, offset: number) {
  const index = editor.text.indexOf(needle);
  if (index < 0 || editor.currentMode !== 'reading') return;
  const at = index + offset;
  let nearest: HTMLElement | undefined;
  let distance = Infinity;
  for (const el of scroller.querySelectorAll<HTMLElement>('.markdown-leaf[data-edit-start]')) {
    const gap = Math.max(0, Number(el.dataset.editStart) - at, at - Number(el.dataset.editEnd));
    if (el.checkVisibility() && gap < distance) {
      nearest = el;
      distance = gap;
    }
  }
  if (!nearest) return;
  const leaf = nearest;
  const raw = leaf.dataset.source!;
  const local = Math.max(0, Math.min(raw.length, at - Number(leaf.dataset.editStart)));
  const display = leaf.textContent ?? '';
  if (!display) return () => {
    const box = leaf.getBoundingClientRect();
    return new DOMRect(box.left + box.width / 2, box.top, 0, box.height);
  };
  let pos = local;
  if (local === raw.length) pos = display.length;
  else if (raw !== display) {
    const runs = inlineRuns(raw, {}, leaf.classList.contains('table-cell-content'));
    if (runs.map(run => run.text).join('') !== display) return;
    pos = visibleBoundary(runs, local);
  }
  const walker = document.createTreeWalker(leaf, NodeFilter.SHOW_TEXT);
  while (walker.nextNode()) {
    const node = walker.currentNode as Text;
    if (pos <= node.length) return () => caretRect(node, pos);
    pos -= node.length;
  }
}

function locate(needle: string, offset: number): () => DOMRect {
  // Search each rendered leaf as a string: emphasis and links may split a match.
  const walker = document.createTreeWalker(scroller, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT);
  let nodes: Text[] = [];
  let leaf: Element | null = null;
  function inLeaf() {
    if (!nodes.length) return;
    const start = nodes.map(node => node.data).join('').indexOf(needle);
    if (start < 0) return;
    let index = start + offset;
    for (const node of nodes) {
      if (index <= node.length) return () => caretRect(node, index);
      index -= node.length;
    }
  }
  while (walker.nextNode()) {
    const node = walker.currentNode;
    if (node === area && !area.hidden) {
      const earlier = inLeaf();
      if (earlier) return earlier;
      nodes = [];
      const start = area.value.indexOf(needle);
      if (start >= 0) return () => fieldRect(start + offset);
    }
    if (!(node instanceof Text)) continue;
    const parent = node.parentElement!;
    if (!parent.checkVisibility() || parent.closest('textarea,button')) continue;
    const owner = parent.closest('.markdown-leaf, .markdown-block');
    if (owner !== leaf) {
      const earlier = inLeaf();
      if (earlier) return earlier;
      leaf = owner;
      nodes = [];
    }
    nodes.push(node);
  }
  const match = inLeaf() ?? sourcePoint(needle, offset);
  if (!match) throw Error('Missing visible text: ' + needle);
  return match;
}

const bridge: T3BrowserBridge = {
  ready: true, load: mount, reopen: mount,
  async exportMarkdown() { return editor.text; },
  async focusText(needle, position = 'end') {
    const offset = typeof position === 'number' ? position : position === 'start' ? 0 :
      position === 'middle' ? Math.floor(needle.length / 2) : needle.length;
    const rectAt = locate(needle, Math.max(0, Math.min(offset, needle.length)));
    const rect = rectAt();
    const box = scroller.getBoundingClientRect();
    scroller.scrollTop += (rect.top + rect.bottom - box.top - box.bottom) / 2;
    await new Promise(requestAnimationFrame);
    const target = rectAt();
    return { x: target.left, y: (target.top + target.bottom) / 2 };
  },
  getEditorRootSelector: () => '#editor .markdown-document',
  getScrollContainerSelector: () => '#editor .markdown-document',
  getDiagnostics: () => ({ mode: editor.currentMode })
};
window.__MB_T3__ = bridge;
