import type { Pipeline, Render } from './types.js';

// Import only the selected pipeline so that other engines do not retain state in the timed process.
export async function renderer(id: Pipeline): Promise<Render> {
  switch (id) {
    case 'jotmori-safe':
      return (await import('./jotmori.js')).jotmoriRenderer();
    case 'markdown-it-safe': {
      const { default: MarkdownIt } = await import('markdown-it');
      const parser = new MarkdownIt('default', { html: false, linkify: true });
      return markdown => parser.render(markdown);
    }
    case 'commonmark-safe': {
      // @ts-expect-error commonmark distributes JavaScript without type declarations
      const { Parser, HtmlRenderer } = await import('commonmark');
      const parser = new Parser();
      const html = new HtmlRenderer({ safe: true });
      return markdown => html.render(parser.parse(markdown));
    }
    case 'micromark-safe': {
      const { micromark } = await import('micromark');
      const { gfm, gfmHtml } = await import('micromark-extension-gfm');
      const options = { extensions: [gfm()], htmlExtensions: [gfmHtml()] };
      return markdown => micromark(markdown, options);
    }
    case 'remark-sanitize': {
      const { unified } = await import('unified');
      const { default: parse } = await import('remark-parse');
      const { default: gfm } = await import('remark-gfm');
      const { default: rehype } = await import('remark-rehype');
      const { default: sanitize } = await import('rehype-sanitize');
      const { default: stringify } = await import('rehype-stringify');
      const processor = unified().use(parse).use(gfm).use(rehype).use(sanitize).use(stringify);
      return markdown => String(processor.processSync(markdown));
    }
    case 'marked-dompurify': {
      const { default: purifier } = await import('isomorphic-dompurify');
      const raw = await renderer('marked-gfm');
      return async markdown => purifier.sanitize(await raw(markdown));
    }
    default: {
      const adapter = await import(`../../adapters/t1/${id}.mjs`);
      return markdown => adapter.transform({ input: { markdown } });
    }
  }
}
