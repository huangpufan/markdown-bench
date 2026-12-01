import { unified } from 'unified';
import parse from 'remark-parse';
import gfm from 'remark-gfm';
import rehype from 'remark-rehype';
import stringify from 'rehype-stringify';
import { profiles } from '../profiles.mjs';

const processor = unified().use(parse).use(gfm)
  .use(rehype, { allowDangerousHtml: true }).use(stringify, { allowDangerousHtml: true });

export const profile = profiles['remark-gfm'];

export function transform({ input }) {
  return String(processor.processSync(input.markdown));
}
