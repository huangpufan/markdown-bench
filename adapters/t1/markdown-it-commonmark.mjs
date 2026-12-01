import MarkdownIt from 'markdown-it';
import { profiles } from '../profiles.mjs';

const parser = new MarkdownIt('commonmark');

export const profile = profiles['markdown-it-commonmark'];

export function transform({ input }) {
  return parser.render(input.markdown);
}
