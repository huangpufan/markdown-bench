import { readFileSync } from 'node:fs';
import type { Capability } from '../../src/t3/types.js';
import type { T3Adapter } from './registry.js';

const lock = JSON.parse(readFileSync(new URL('../../package-lock.json', import.meta.url), 'utf8'));
const capabilities: Capability[] = [
  'basic_typing', 'structured_block_editing', 'inline_shortcuts', 'clipboard_paste',
  'zero_jump_geometry', 'cjk_ime', 'table_editing', 'codeblock_editing', 'undo_redo',
  'reopen_persistence', 'state_machine_fuzz',
];

export const tiptapMilkdownAdapters: T3Adapter[] = [
  ['tiptap', 'Tiptap', '@tiptap/core'],
  ['milkdown', 'Milkdown', '@milkdown/kit'],
].map(([adapter_id, name, package_name]) => ({
  page: adapter_id + '/index.html',
  profile: {
    adapter_id, name, package_name, version: lock.packages['node_modules/' + package_name].version,
    paradigm: 'model_wysiwyg', roundtrip_policy: 'semantic_ast', capabilities: [...capabilities],
  },
}));
