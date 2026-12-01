import { nativeParser } from '../native/parser.mjs';

export const { profile, module } = nativeParser('pulldown-cmark', 'pulldown-cmark (GFM)', 'pulldown-cmark',
  ['footnotes', 'math_dollars', 'wikilinks']);
