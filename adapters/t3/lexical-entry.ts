import { readFileSync } from 'node:fs';
import type { T3Adapter } from './registry.js';

const installed = JSON.parse(readFileSync(new URL('../../node_modules/lexical/package.json', import.meta.url), 'utf8'));

export const lexicalAdapter: T3Adapter = {
  page: 'lexical/index.html',
  profile: {
    adapter_id: 'lexical',
    name: 'Lexical',
    version: installed.version,
    package_name: 'lexical',
    paradigm: 'model_wysiwyg',
    roundtrip_policy: 'semantic_ast',
    capabilities: ['basic_typing', 'structured_block_editing', 'inline_shortcuts', 'clipboard_paste',
      'zero_jump_geometry', 'cjk_ime', 'codeblock_editing', 'undo_redo', 'reopen_persistence', 'state_machine_fuzz'],
  },
};
