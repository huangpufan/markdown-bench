import { createRequire } from 'node:module';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import type { TokensList } from 'marked';

export const jotmoriRoot = resolve(process.env.JOTMORI_ROOT || '/home/hpf/project/suishouji');

export async function jotmoriRenderer() {
  const fromEditor = createRequire(resolve(jotmoriRoot, 'package.json'));
  const lexerModule = pathToFileURL(resolve(jotmoriRoot, 'src/editor/safe-marked.ts')).href;
  const { safeMarkedLexer }: { safeMarkedLexer: (source: string) => TokensList | null } = await import(lexerModule);
  const { marked }: typeof import('marked') = await import(pathToFileURL(fromEditor.resolve('marked')).href);
  const { default: purifier } = await import('isomorphic-dompurify');
  // The editor's sanitizedFragment policy, executed against an isolated DOM.
  const FORBID_TAGS = ['style', 'textarea', 'form', 'iframe', 'object', 'embed', 'base', 'meta',
    'applet', 'script', 'title', 'xmp', 'noembed', 'noframes', 'plaintext'];
  return (markdown: string) => {
    const tokens = safeMarkedLexer(markdown);
    if (tokens === null) {
      const literal = markdown.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
      return `<pre class="markdown-leaf">${literal}</pre>`;
    }
    const fragment = purifier.sanitize(marked.parser(tokens), { RETURN_DOM_FRAGMENT: true, FORBID_TAGS });
    for (const input of fragment.querySelectorAll('input')) {
      if (input.type !== 'checkbox' || !input.disabled) input.remove();
    }
    fragment.normalize();
    for (const el of fragment.querySelectorAll('[data-edit-start],[data-edit-end],[data-source]')) {
      for (const name of ['data-edit-start', 'data-edit-end', 'data-source']) el.removeAttribute(name);
    }
    for (const link of fragment.querySelectorAll('a')) link.draggable = false;
    const container = fragment.ownerDocument.createElement('div');
    container.append(fragment);
    return container.innerHTML;
  };
}
