import { CodeNode } from '@lexical/code';
import { registerTabIndentation } from '@lexical/extension';
import { createEmptyHistoryState, registerHistory } from '@lexical/history';
import { LinkNode } from '@lexical/link';
import { ListItemNode, ListNode, registerCheckList, registerList } from '@lexical/list';
import {
  $convertFromMarkdownString, $convertToMarkdownString, CHECK_LIST,
  registerMarkdownShortcuts, TRANSFORMERS,
} from '@lexical/markdown';
import { HeadingNode, QuoteNode, registerRichText } from '@lexical/rich-text';
import {
  registerTablePlugin, registerTableSelectionObserver, TableCellNode, TableNode, TableRowNode,
} from '@lexical/table';
import { createEditor, mergeRegister, type LexicalEditor } from 'lexical';
import type { Position, T3BrowserBridge } from '../../../src/t3/types.js';

const ALL_TRANSFORMERS = [CHECK_LIST, ...TRANSFORMERS];
const container = document.querySelector<HTMLElement>('#editor')!;
let editor: LexicalEditor;
let unregister: (() => void) | undefined;

async function mount(markdown: string) {
  editor?.setRootElement(null);
  unregister?.();

  const root = document.createElement('div');
  root.id = 'editor-root';
  root.contentEditable = 'true';
  root.setAttribute('role', 'textbox');
  root.setAttribute('aria-label', 'Markdown editor');
  root.setAttribute('aria-multiline', 'true');
  container.replaceChildren(root);
  container.scrollTop = 0;

  editor = createEditor({
    namespace: 'markdown-bench-lexical',
    nodes: [HeadingNode, QuoteNode, ListNode, ListItemNode, CodeNode, LinkNode,
      TableNode, TableRowNode, TableCellNode],
    theme: { code: 'code' },
    onError(error) { throw error; },
  });
  editor.setRootElement(root);
  unregister = mergeRegister(
    registerRichText(editor),
    registerHistory(editor, createEmptyHistoryState(), 300),
    registerList(editor),
    registerCheckList(editor),
    registerTabIndentation(editor),
    registerTablePlugin(editor),
    registerTableSelectionObserver(editor),
    registerMarkdownShortcuts(editor, ALL_TRANSFORMERS),
  );
  editor.update(() => $convertFromMarkdownString(markdown, ALL_TRANSFORMERS), { discrete: true });
}

async function focusText(needle: string, position: Position = 'end') {
  const root = editor.getRootElement()!;
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  const nodes: Text[] = [];
  while (walker.nextNode()) nodes.push(walker.currentNode as Text);

  // Formatting can split a visible phrase across several DOM text nodes.
  const start = nodes.map(node => node.data).join('').indexOf(needle);
  if (start < 0) throw Error('Missing text: ' + needle);
  const offset = typeof position === 'number' ? position : position === 'start' ? 0 :
    position === 'middle' ? Math.floor(needle.length / 2) : needle.length;
  let remaining = start + offset;
  for (const node of nodes) {
    if (remaining < node.length || (remaining === node.length && offset > 0)) {
      const range = document.createRange();
      range.setStart(node, remaining);
      range.collapse(true);
      const rect = range.getBoundingClientRect();
      const scroller = container.getBoundingClientRect();
      container.scrollTop += (rect.top + rect.bottom - scroller.top - scroller.bottom) / 2;
      await new Promise(requestAnimationFrame);
      const caret = range.getBoundingClientRect();
      return { x: caret.left, y: (caret.top + caret.bottom) / 2 };
    }
    remaining -= node.length;
  }
  throw Error('No text coordinates for ' + needle);
}

const bridge: T3BrowserBridge = {
  ready: true,
  load: mount,
  reopen: mount,
  async exportMarkdown() {
    return editor.getEditorState().read(() => $convertToMarkdownString(ALL_TRANSFORMERS));
  },
  focusText,
  getEditorRootSelector: () => '#editor-root',
  getScrollContainerSelector: () => '#editor',
};
window.__MB_T3__ = bridge;
