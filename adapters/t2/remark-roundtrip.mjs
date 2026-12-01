import { unified } from 'unified';
import parse from 'remark-parse';
import gfm from 'remark-gfm';
import frontmatter from 'remark-frontmatter';
import stringify from 'remark-stringify';
import { profiles } from '../profiles.mjs';
import { editedSource } from '../profile.mjs';

const processor = unified().use(parse).use(gfm).use(frontmatter).use(stringify);

export const profile = profiles['remark-roundtrip'];

export function transform({ input }) {
  return String(processor.processSync(editedSource(input)));
}
