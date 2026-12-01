import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { createStdioAdapter } from '../../src/core/stdio-bridge.ts';

const versions = JSON.parse(readFileSync(new URL('./versions.json', import.meta.url), 'utf8'));

export function nativeParser(engine, name, packageName, features) {
  /** @type {import('../../src/core/types.js').Profile} */
  const profile = {
    adapter_id: engine + '-gfm', name, package_name: packageName, version: versions[packageName],
    category: 'parser', tracks: ['T1'], dialect: 'gfm', equivalence_modes: ['html_semantic'],
    supported_features: ['html_raw', 'tables', 'strikethrough', 'task_lists', ...features],
    roundtrip_policy: 'n/a', known_divergences: [],
  };
  const filename = engine + '-adapter' + (process.platform === 'win32' ? '.exe' : '');
  const binary = fileURLToPath(new URL('./bin/' + filename, import.meta.url));
  return { profile, module: createStdioAdapter(binary, ['--mode', 'gfm']) };
}
