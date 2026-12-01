import MarkdownIt from 'markdown-it';
import { profiles } from '../profiles.mjs';

const parser = new MarkdownIt('default', { html: true, linkify: true });

export const profile = profiles['markdown-it-default'];

export function transform({ input }) {
  return parser.render(input.markdown);
}
