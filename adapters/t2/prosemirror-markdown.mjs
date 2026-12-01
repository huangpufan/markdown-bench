import { defaultMarkdownParser, defaultMarkdownSerializer } from 'prosemirror-markdown';
import { profiles } from '../profiles.mjs';
import { editedSource } from '../profile.mjs';

export const profile = profiles['prosemirror-markdown'];

export function transform({ input }) {
  return defaultMarkdownSerializer.serialize(defaultMarkdownParser.parse(editedSource(input)));
}
