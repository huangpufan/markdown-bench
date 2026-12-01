import '@milkdown/kit/prose/view/style/prosemirror.css';
import { Editor, defaultValueCtx, rootCtx } from '@milkdown/kit/core';
import { commonmark } from '@milkdown/kit/preset/commonmark';
import { gfm } from '@milkdown/kit/preset/gfm';
import { history } from '@milkdown/kit/plugin/history';
import { clipboard } from '@milkdown/kit/plugin/clipboard';
import { listener } from '@milkdown/kit/plugin/listener';
import { getMarkdown } from '@milkdown/kit/utils';
import { focusText } from '../tiptap/focus-text.js';
import type { T3BrowserBridge } from '../../../src/t3/types.js';

const root = document.querySelector<HTMLElement>('#editor')!;
let editor: Editor;
async function mount(markdown: string) {
  await editor?.destroy();
  root.replaceChildren();
  editor = await Editor.make()
    .config(ctx => {
      ctx.set(rootCtx, root);
      ctx.set(defaultValueCtx, markdown);
    })
    .use(commonmark)
    .use(gfm)
    .use(history)
    .use(clipboard)
    .use(listener)
    .create();
}

window.__MB_T3__ = {
  ready: true,
  load: mount,
  reopen: mount,
  async exportMarkdown() { return editor.action(getMarkdown()); },
  focusText,
  getEditorRootSelector: () => '#editor .ProseMirror',
  getScrollContainerSelector: () => '#editor',
} satisfies T3BrowserBridge;
