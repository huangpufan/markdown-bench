import { createRequire } from 'node:module';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import type { TokensList } from 'marked';

export const jotmoriRoot = resolve(process.env.JOTMORI_ROOT || '/home/hpf/project/suishouji');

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
