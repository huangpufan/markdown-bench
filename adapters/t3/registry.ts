import { readFileSync } from 'node:fs';
import type { T3Profile, Capability } from '../../src/t3/types.js';
import { tiptapMilkdownAdapters } from './tiptap-milkdown-entries.js';
import { lexicalAdapter } from './lexical-entry.js';
import { jotmoriAdapter } from './jotmori-entry.js';

const sourceCapabilities: Capability[] = ['basic_typing', 'clipboard_paste', 'zero_jump_geometry',
  'cjk_ime', 'table_editing', 'codeblock_editing', 'undo_redo', 'reopen_persistence', 'state_machine_fuzz'];
const lock = JSON.parse(readFileSync(new URL('../../package-lock.json', import.meta.url), 'utf8'));
export interface T3Adapter { profile: T3Profile; page: string }
export const adapters: T3Adapter[] = [
  { page: 'codemirror6/index.html', profile: { adapter_id: 'codemirror6', name: 'CodeMirror 6',
    version: lock.packages['node_modules/@codemirror/view'].version, package_name: '@codemirror/view',
    paradigm: 'source', roundtrip_policy: 'lossless_source', capabilities: [...sourceCapabilities] } },
  { page: 'textarea-baseline/index.html', profile: { adapter_id: 'textarea-baseline', name: 'Textarea Baseline',
    version: '1', package_name: 'native-textarea', paradigm: 'source', roundtrip_policy: 'lossless_source',
    capabilities: [...sourceCapabilities] } },
  ...tiptapMilkdownAdapters,
  lexicalAdapter,
  ...(jotmoriAdapter ? [jotmoriAdapter] : []),
];
