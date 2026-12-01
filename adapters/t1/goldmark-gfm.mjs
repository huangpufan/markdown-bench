import { nativeParser } from '../native/parser.mjs';

export const { profile, module } = nativeParser('goldmark', 'goldmark (GFM)', 'github.com/yuin/goldmark',
  ['autolinks']);
