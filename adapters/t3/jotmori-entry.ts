import { existsSync, readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import type { T3Adapter } from './registry.js';

const repoRoot = dirname(fileURLToPath(new URL('../../package.json', import.meta.url)));

function detectJotmoriRoot(): string {
  if (process.env.JOTMORI_ROOT) return resolve(process.env.JOTMORI_ROOT);
  for (const name of ['jotmori', 'suishouji']) {
    const candidate = resolve(repoRoot, '..', name);
    if (existsSync(resolve(candidate, 'src/markdown.ts'))) return candidate;
  }
  return resolve(repoRoot, '..', 'jotmori');
}

export const jotmoriRoot = detectJotmoriRoot();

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
