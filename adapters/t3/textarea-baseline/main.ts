import type { T3BrowserBridge } from '../../../src/t3/types.js';

let area: HTMLTextAreaElement;
async function mount(markdown: string) {
  area = document.createElement('textarea');
  area.setAttribute('aria-label', 'Markdown');
  area.wrap = 'off';
  area.spellcheck = false;
  area.value = markdown;
  document.querySelector('#editor')!.replaceChildren(area);
}
const bridge: T3BrowserBridge = {
  ready: true, load: mount, reopen: mount,
  async exportMarkdown() { return area.value; },
  async focusText(needle, position = 'end') {
    const start = area.value.indexOf(needle);
    if (start < 0) throw Error('Missing text: ' + needle);
    const offset = typeof position === 'number' ? position : position === 'start' ? 0 :
      position === 'middle' ? Math.floor(needle.length / 2) : needle.length;
    const lines = area.value.slice(0, start + offset).split('\n');
    const style = getComputedStyle(area);
    // Measure the prefix using the browser's glyph shaping, including fallback emoji fonts.
    const ruler = document.createElement('span');
    Object.assign(ruler.style, { position: 'fixed', visibility: 'hidden', whiteSpace: 'pre',
      font: style.font, tabSize: style.tabSize });
    ruler.textContent = lines.at(-1)!;
    document.body.append(ruler);
    const width = ruler.getBoundingClientRect().width;
    ruler.remove();
    const lineHeight = parseFloat(style.lineHeight);
    const y = (lines.length - 0.5) * lineHeight + parseFloat(style.paddingTop);
    const x = width + parseFloat(style.paddingLeft);
    area.scrollTop = y - area.clientHeight / 2;
    area.scrollLeft = x - area.clientWidth / 2;
    const rect = area.getBoundingClientRect();
    return { x: rect.left + area.clientLeft + x - area.scrollLeft,
      y: rect.top + area.clientTop + y - area.scrollTop };
  },
  getEditorRootSelector: () => 'textarea',
  getScrollContainerSelector: () => 'textarea'
};
window.__MB_T3__ = bridge;
