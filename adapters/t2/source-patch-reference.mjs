import { profiles } from '../profiles.mjs';
import { editedSource } from '../profile.mjs';

export const profile = profiles['source-patch-reference'];

export function transform({ input }) {
  return editedSource(input);
}
