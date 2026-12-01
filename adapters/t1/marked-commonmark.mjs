import { Marked } from 'marked';
import { profiles } from '../profiles.mjs';

const parser = new Marked({ gfm: false });

export const profile = profiles['marked-commonmark'];

export function transform({ input }) {
  return parser.parse(input.markdown);
}
