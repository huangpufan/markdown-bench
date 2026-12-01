import { Parser, HtmlRenderer } from 'commonmark';
import { profiles } from '../profiles.mjs';

const parser = new Parser();
const renderer = new HtmlRenderer();

export const profile = profiles['commonmark-js'];

export function transform({ input }) {
  return renderer.render(parser.parse(input.markdown));
}
