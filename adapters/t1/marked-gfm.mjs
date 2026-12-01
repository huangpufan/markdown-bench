import { Marked } from 'marked';
import { profiles } from '../profiles.mjs';

const parser = new Marked({ gfm: true });

export const profile = profiles['marked-gfm'];

export function transform({ input }) {
  return parser.parse(input.markdown);
}
