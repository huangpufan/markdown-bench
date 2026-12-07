import { existsSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import type { TokensList } from 'marked';

const repoRoot = dirname(fileURLToPath(new URL('../../package.json', import.meta.url)));

function detectJotmoriRoot(): string {
  if (process.env.JOTMORI_ROOT) return resolve(process.env.JOTMORI_ROOT);
  for (const name of ['jotmori', 'suishouji']) {
    const candidate = resolve(repoRoot, '..', name);
    if (existsSync(resolve(candidate, 'src/editor/safe-marked.ts'))) return candidate;
  }
  return resolve(repoRoot, '..', 'jotmori');
}

export const jotmoriRoot = detectJotmoriRoot();

export async function jotmoriRenderer() {
  const fromEditor = createRequire(resolve(jotmoriRoot, 'package.json'));
  const lexerModule = pathToFileURL(resolve(jotmoriRoot, 'src/editor/safe-marked.ts')).href;
  const htmlModule = pathToFileURL(resolve(jotmoriRoot, 'src/editor/html.ts')).href;
  const { safeMarkedLexer }: { safeMarkedLexer: (source: string) => TokensList | null } = await import(lexerModule);
  const { sanitizeReadingFragment }: {
    sanitizeReadingFragment: (html: string, purifier?: unknown) => DocumentFragment;
  } = await import(htmlModule);
  const { marked }: typeof import('marked') = await import(pathToFileURL(fromEditor.resolve('marked')).href);
  const { default: purifier } = await import('isomorphic-dompurify');
  return (markdown: string) => {
    const tokens = safeMarkedLexer(markdown);
    if (tokens === null) {
      const literal = markdown.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
      return `<pre class="markdown-leaf">${literal}</pre>`;
    }
    const fragment = sanitizeReadingFragment(marked.parser(tokens), purifier);
    const container = fragment.ownerDocument.createElement('div');
    container.append(fragment);
    return container.innerHTML;
  };
}
