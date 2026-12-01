import { EditorView, keymap } from '@codemirror/view';
import { EditorState } from '@codemirror/state';
import { markdown } from '@codemirror/lang-markdown';
import { defaultKeymap, history, historyKeymap, indentWithTab } from '@codemirror/commands';
import type { T3BrowserBridge } from '../../../src/t3/types.js';

let view: EditorView;
async function mount(doc: string) {
  view?.destroy();
  view = new EditorView({ parent: document.querySelector('#editor')!, state: EditorState.create({
    doc, extensions: [markdown(), history(), keymap.of([...historyKeymap, indentWithTab, ...defaultKeymap])]
  }) });
}
const bridge: T3BrowserBridge = {
  ready: true, load: mount, reopen: mount,
  async exportMarkdown() { return view.state.doc.toString(); },
  async focusText(needle, position = 'end') {
    const start = view.state.doc.toString().indexOf(needle);
    if (start < 0) throw Error('Missing text: ' + needle);
    const offset = typeof position === 'number' ? position : position === 'start' ? 0 :
      position === 'middle' ? Math.floor(needle.length / 2) : needle.length;
    const pos = start + offset;
    view.dispatch({ effects: EditorView.scrollIntoView(pos, { y: 'center' }) });
    await new Promise(requestAnimationFrame);
    const rect = view.coordsAtPos(pos);
    if (!rect) throw Error('No visible coordinates for ' + needle);
    return { x: rect.left, y: (rect.top + rect.bottom) / 2 };
  },
  getEditorRootSelector: () => '.cm-editor',
  getScrollContainerSelector: () => '.cm-scroller'
};
window.__MB_T3__ = bridge;
