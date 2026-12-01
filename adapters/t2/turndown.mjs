import TurndownService from 'turndown';
import { profiles } from '../profiles.mjs';

export const profile = profiles['turndown'];

export function transform({ input, options }) {
  return new TurndownService(options).turndown(input.html);
}
