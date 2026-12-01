import { nativeParser } from '../native/parser.mjs';

export const { profile, module } = nativeParser('comrak', 'Comrak (GFM)', 'comrak',
  ['autolinks', 'tagfilter', 'footnotes', 'math_dollars']);
