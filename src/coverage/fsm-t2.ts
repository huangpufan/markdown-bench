import type { Case } from '../core/types.js';
import { grammar, hardBreak, toml, yaml } from './grammar.js';
import { rules } from './types.js';

const source = rules<Case>('source_preservation'),
  edit = rules<Case>('edit_and_convergence');
const html = rules<Case>('html2md_clipboard');
const result = (c: Case) => {
  const md = c.input.markdown,
    change = c.input.edit;
  if (md === undefined || c.equivalence_mode !== 'byte_exact') return;
  if (c.direction === 'md->md:roundtrip' && !change) return md;
  if (
    c.direction === 'md->edit->md' &&
    change &&
    change.start >= 0 &&
    change.end >= change.start &&
    change.end <= md.length
  )
    return md.slice(0, change.start) + change.replacement + md.slice(change.end);
};
function preserved(state: string, id: string, pattern: RegExp | ((s: string) => boolean)) {
  const matches = typeof pattern === 'function' ? pattern : (s: string) => pattern.test(s);
  return source(
    state,
    id,
    'saved_source',
    (c) =>
      c.input.markdown !== undefined &&
      c.expected.markdown !== undefined &&
      result(c) === c.expected.markdown &&
      matches(c.input.markdown) &&
      matches(c.expected.markdown)
  );
}
function clipboard(id: string, test: (s: string) => boolean) {
  return html(
    'clipboard_html',
    id,
    'markdown',
    (c) => c.direction === 'html->md' && typeof c.expected.markdown === 'string' && !!c.input.html && test(c.input.html)
  );
}
function listMarkers(md: string) {
  const tree = grammar(md);
  return tree.nodes.flatMap((n) => {
    if (n.type !== 'listItem') return [];
    const match = /^(?:\d+([.)])|([-+*]))(?:\s|$)/.exec(tree.source(n));
    return match ? [match[1] ?? match[2]] : [];
  });
}
export const t2 = [
  preserved('metadata', 'yaml_frontmatter', yaml),
  preserved('metadata', 'toml_frontmatter', toml),
  preserved('line_endings', 'crlf_preserved', /\r\n/),
  preserved('line_endings', 'mixed_eol_preserved', (s) => /\r\n/.test(s) && /(?<!\r)\n/.test(s)),
  preserved('list', 'bullet_marker_variants', (s) => new Set(listMarkers(s).filter((m) => '-+*'.includes(m))).size > 1),
  preserved('list', 'ordered_marker_variants', (s) => {
    const markers = listMarkers(s);
    return markers.includes('.') && markers.includes(')');
  }),
  preserved('code', 'long_and_tilde_fences', /^ {0,3}(?:`{4,}|~{3,})/m),
  preserved('heading', 'setext_headings', (s) =>
    grammar(s).has('heading', (n) => /\n *[=-]+$/.test(grammarSource(s, n)))
  ),
  preserved('link', 'ref_link_definitions', (s) => grammar(s).has('definition')),
  preserved(
    'table',
    'table_alignment_padding',
    (s) => grammar(s).has('table', (n) => n.type === 'table' && !!n.align?.some(Boolean)) && /\| +\S/.test(s)
  ),
  preserved('table', 'table_escaped_pipe', (s) => grammar(s).has('tableCell', (n) => /\\\|/.test(grammarSource(s, n)))),
  preserved('table', 'table_empty_cell', (s) =>
    grammar(s).has('tableCell', (n) => n.type === 'tableCell' && !n.children.length)
  ),
  preserved('quote', 'lazy_blockquote', (s) =>
    grammar(s).has('blockquote', (n) => /^>[^\n]+\n[^\s>]/m.test(grammarSource(s, n)))
  ),
  preserved('code', 'indented_code', (s) =>
    grammar(s).has('code', (n) => !/^(?:`{3,}|~{3,})/.test(grammarSource(s, n).trimStart()))
  ),
  preserved('html', 'raw_html_and_comments', (s) => grammar(s).has('html')),
  preserved('paragraph', 'hard_break_variants', (s) => hardBreak.test(s) && grammar(s).has('break')),
  preserved('unicode', 'unicode_cjk_zwj_rtl', /\p{Script=Han}|\u200d|[\u0590-\u08ff]/u),
  preserved('extension', 'extension_syntax_roundtrip', /\$[^\s$\d][^$\n]*\$|\[\^[^\]]+\]|^> \[!\w+\]|\[\[[^\]]+\]\]/m),
  edit('source', 'surgical_unrelated_lines_preserved', 'saved_source', (c) => {
    const md = c.input.markdown,
      change = c.input.edit;
    if (
      !change ||
      !md ||
      !c.expected.preserve_unchanged_lines ||
      c.direction !== 'md->edit->md' ||
      result(c) !== c.expected.markdown ||
      md === c.expected.markdown
    )
      return false;
    return (
      md.slice(0, change.start).split('\n').slice(0, -1).some(Boolean) ||
      md.slice(change.end).split('\n').slice(1).some(Boolean)
    );
  }),
  edit(
    'source',
    'noop_roundtrip',
    'saved_source',
    (c) =>
      c.direction === 'md->md:roundtrip' && typeof c.expected.markdown === 'string' && result(c) === c.expected.markdown
  ),
  edit(
    'source',
    'canonical_formatter_idempotency',
    'canonical',
    (c) =>
      c.direction === 'md->md:format' &&
      c.equivalence_mode === 'canonical_idempotent' &&
      typeof c.input.markdown === 'string' &&
      typeof c.expected.markdown === 'string'
  ),
  clipboard('standard_html2md', (s) => /<\/?[a-z][\s>\/]/i.test(s) || /<[a-z][a-z0-9]+[\s>]/i.test(s)),
  clipboard('dirty_clipboard_google_docs', (s) => /<[^>]+(?:docs-internal-guid-|data-google-docs)/i.test(s)),
  clipboard('dirty_clipboard_notion_feishu_word', (s) =>
    /<[^>]+(?:notion-|data-lark-|data-feishu-|mso-|MsoNormal|urn:schemas-microsoft-com)/i.test(s)
  ),
  clipboard(
    'dirty_clipboard_github_confluence_table',
    (s) =>
      /<table\b/i.test(s) &&
      /<[^>]+(?:data-snippet-clipboard|markdown-body|confluenceTable|data-linked-resource-version)/i.test(s)
  )
];
function grammarSource(s: string, n: ReturnType<typeof grammar>['nodes'][number]) {
  return s.slice(n.position!.start.offset, n.position!.end.offset);
}
