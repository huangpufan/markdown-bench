import { decodeHTML } from 'entities';
import { SAXParser } from 'parse5-sax-parser';

const blocks = new Set(('address article aside blockquote body button canvas caption col colgroup dd details div dl dt ' +
  'embed fieldset figcaption figure footer form h1 h2 h3 h4 h5 h6 header hgroup hr iframe li main map nav ' +
  'object ol output p pre progress script section style table tbody td textarea tfoot th thead tr ul video').split(' '));
const booleans = new Set(('allowfullscreen async autofocus autoplay checked controls default defer disabled ' +
  'formnovalidate hidden inert ismap itemscope loop multiple muted nomodule novalidate open playsinline readonly ' +
  'required reversed selected').split(' '));
const verbatim = new Set(['pre', 'code', 'textarea', 'script', 'style']);
const voids = new Set('area base br col embed hr img input link meta param source track wbr'.split(' '));
const escape = (value: string) => value.replaceAll('&', '&amp;').replaceAll('<', '&lt;')
  .replaceAll('>', '&gt;').replaceAll('"', '&quot;');

// In HTML mode parse5 emits CDATA as a bogus comment ending at the first ">".
// Locate actual declaration tokens first so CDATA-like text in attributes and scripts stays text.
function protectCdata(input: string) {
  const contents = new Map<string, string>();
  if (!input.includes('<![CDATA[')) return { html: input, contents };
  const parser = new SAXParser({ sourceCodeLocationInfo: true });
  let marker = 'markdown-bench-cdata-';
  while (input.includes(marker)) marker += '-';
  let cursor = 0;
  let html = '';
  parser.on('comment', ({ sourceCodeLocation: loc }) => {
    if (!loc || loc.startOffset < cursor || !input.startsWith('<![CDATA[', loc.startOffset)) return;
    const end = input.indexOf(']]>', loc.startOffset + 9);
    if (end < 0) return;
    const id = marker + contents.size;
    contents.set(id, input.slice(loc.startOffset, end + 3));
    html += input.slice(cursor, loc.startOffset) + '<!--' + id + '-->';
    cursor = end + 3;
  });
  parser.end(input);
  return { html: html + input.slice(cursor), contents };
}

/** Tokenization keeps raw HTML fragments (including stand-alone table rows) observable. */
export function normalizeHtml(input: string): string {
  const { html, contents } = protectCdata(input);
  const parser = new SAXParser({ sourceCodeLocationInfo: true });
  let result = '';
  let trimLeading = false;
  let afterBreak = false;
  const protectedTags: string[] = [];
  function boundary(tag: string) {
    if (blocks.has(tag) && !protectedTags.length) result = result.replace(/[ \t\r\n\f]+$/, '');
  }
  parser.on('startTag', ({ tagName, attrs, selfClosing }) => {
    boundary(tagName);
    result += '<' + tagName;
    const sorted = attrs.map(a => ({ name: a.prefix ? a.prefix + ':' + a.name : a.name, value: a.value }))
      .sort((a, b) => a.name < b.name ? -1 : a.name > b.name ? 1 : 0);
    for (const { name, value } of sorted) {
      result += ' ' + name;
      if (!booleans.has(name)) result += '="' + escape(value) + '"';
    }
    result += selfClosing && !voids.has(tagName) ? '/>' : '>';
    if (verbatim.has(tagName)) protectedTags.push(tagName);
    trimLeading = blocks.has(tagName);
    afterBreak = tagName === 'br';
  });
  parser.on('endTag', ({ tagName }) => {
    boundary(tagName);
    if (protectedTags.at(-1) === tagName) protectedTags.pop();
    if (!voids.has(tagName)) result += '</' + tagName + '>';
    trimLeading = blocks.has(tagName);
    afterBreak = false;
  });
  parser.on('text', ({ text, sourceCodeLocation: loc }) => {
    const context = protectedTags.at(-1);
    const rawText = context === 'script' || context === 'style';
    if (context && loc) {
      const raw = html.slice(loc.startOffset, loc.endOffset);
      if (rawText) text = raw;
      else if (raw.includes('\r')) text = decodeHTML(raw);
    }
    if (!protectedTags.length) {
      if (afterBreak) text = text.replace(/^\n+/, '');
      text = text.replace(/[ \t\r\n\f]+/g, ' ');
      if (trimLeading) text = text.replace(/^ /, '');
    }
    result += rawText ? text : escape(text);
    trimLeading = afterBreak = false;
  });
  parser.on('comment', ({ text, sourceCodeLocation: loc }) => {
    const original = loc && html.slice(loc.startOffset, loc.endOffset);
    result += contents.get(text) ?? (original?.startsWith('<?') ? original : '<!--' + text + '-->');
    trimLeading = afterBreak = false;
  });
  parser.on('doctype', ({ name, publicId, systemId }) => {
    result += '<!DOCTYPE ' + name + (publicId ? ' PUBLIC "' + publicId + '"' : '') +
      (systemId ? (publicId ? ' "' : ' SYSTEM "') + systemId + '"' : '') + '>';
    trimLeading = afterBreak = false;
  });
  parser.end(html);
  return result;
}
