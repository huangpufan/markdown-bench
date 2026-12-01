import type { Position } from '../../../src/t3/types.js';

// Both editors render their content in a ProseMirror view inside this scroller.
export async function focusText(needle: string, position: Position = 'end') {
  const scroller = document.querySelector<HTMLElement>('#editor')!;
  const root = scroller.querySelector('.ProseMirror')!;
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  while (walker.nextNode()) {
    const text = walker.currentNode as Text;
    if (!text.parentElement?.isContentEditable) continue;
    const start = text.data.indexOf(needle);
    if (start < 0 || !text.length) continue;
    const relative = typeof position === 'number' ? position : position === 'start' ? 0 :
      position === 'middle' ? Math.floor(needle.length / 2) : needle.length;
    const offset = start + Math.min(needle.length, Math.max(0, relative));
    const range = document.createRange();
    range.setStart(text, offset);
    range.collapse(true);

    // When a browser omits the caret box, measure the adjacent character's edge.
    const atEnd = offset === text.length;
    const useCharacter = !range.getBoundingClientRect().height;
    if (useCharacter) {
      const char = atEnd ? offset - 1 : offset;
      range.setStart(text, char);
      range.setEnd(text, char + 1);
    }
    const bounds = scroller.getBoundingClientRect();
    const before = range.getBoundingClientRect();
    scroller.scrollBy((before.left + before.right - bounds.left - bounds.right) / 2,
      (before.top + before.bottom - bounds.top - bounds.bottom) / 2);
    await new Promise(requestAnimationFrame);
    const rect = range.getBoundingClientRect();
    if (!rect.height) throw Error('No visible coordinates for ' + needle);
    return { x: useCharacter && atEnd ? rect.right : rect.left, y: (rect.top + rect.bottom) / 2 };
  }
  throw Error('Missing text: ' + needle);
}
