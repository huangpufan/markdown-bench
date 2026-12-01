import { format } from 'prettier';
import { profiles } from '../profiles.mjs';

export const profile = profiles['prettier-markdown'];

export function transform({ input, options }) {
  return format(input.markdown, { parser: 'markdown', ...options });
}
