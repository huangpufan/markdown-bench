import { micromark } from 'micromark';
import { gfm, gfmHtml } from 'micromark-extension-gfm';
import { profiles } from '../profiles.mjs';

const options = { allowDangerousHtml: true, extensions: [gfm()], htmlExtensions: [gfmHtml()] };

export const profile = profiles['micromark-gfm'];

export function transform({ input }) {
  return micromark(input.markdown, options);
}
