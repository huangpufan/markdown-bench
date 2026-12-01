import { MarkdownManager } from '@tiptap/markdown';
import StarterKit from '@tiptap/starter-kit';
import { profiles } from '../profiles.mjs';
import { editedSource } from '../profile.mjs';

const manager = new MarkdownManager({ extensions: [StarterKit] });

export const profile = profiles['tiptap-markdown'];

export function transform({ input }) {
  return manager.serialize(manager.parse(editedSource(input)));
}
