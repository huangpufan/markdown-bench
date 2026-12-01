import { Editor } from '@tiptap/core';
import { StarterKit } from '@tiptap/starter-kit';
import { Markdown } from '@tiptap/markdown';
import { TableKit } from '@tiptap/extension-table';
import { TaskList } from '@tiptap/extension-task-list';
import { TaskItem } from '@tiptap/extension-task-item';
import { focusText } from './focus-text.js';
import type { T3BrowserBridge } from '../../../src/t3/types.js';

const element = document.querySelector<HTMLElement>('#editor')!;
let editor: Editor;
async function mount(markdown: string) {
  editor?.destroy();
  element.replaceChildren();
  editor = new Editor({
    element,
    extensions: [StarterKit, Markdown, TableKit, TaskList, TaskItem],
    content: markdown,
    contentType: 'markdown',
  });
}

window.__MB_T3__ = {
  ready: true,
  load: mount,
  reopen: mount,
  async exportMarkdown() { return editor.getMarkdown(); },
  focusText,
  getEditorRootSelector: () => '#editor .ProseMirror',
  getScrollContainerSelector: () => '#editor',
} satisfies T3BrowserBridge;
