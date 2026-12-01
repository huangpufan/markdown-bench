import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import type { T3Adapter } from './registry.js';

export const jotmoriRoot = resolve(process.env.JOTMORI_ROOT || '/home/hpf/project/suishouji');

export const jotmoriAdapter: T3Adapter | null = existsSync(resolve(jotmoriRoot, 'src/markdown.ts')) ? {
  page: 'jotmori/index.html',
  profile: {
    adapter_id: 'jotmori', name: 'Jotmori (Live Preview)', package_name: 'jotmori',
    version: JSON.parse(readFileSync(resolve(jotmoriRoot, 'package.json'), 'utf8')).version,
    paradigm: 'live_preview', roundtrip_policy: 'lossless_source',
    capabilities: ['basic_typing', 'structured_block_editing', 'inline_shortcuts', 'clipboard_paste',
      'zero_jump_geometry', 'cjk_ime', 'table_editing', 'codeblock_editing', 'undo_redo',
      'reopen_persistence', 'state_machine_fuzz']
  }
} : null;
