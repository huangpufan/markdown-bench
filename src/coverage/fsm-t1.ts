import type { Case } from '../core/types.js';
import { grammar, hardBreak, toml, yaml } from './grammar.js';
import { rules } from './types.js';

export function readGrammar(c: Case) {
  const md = c.input.markdown!;
  return {
    ...grammar(
      md,
      c.dialect === 'gfm' || c.required_features.some((k) => ['tables', 'strikethrough', 'autolinks'].includes(k))
    ),
    md,
    html: c.expected.html ?? '',
    dialect: c.dialect,
    id: c.id
  };
}
type Input = ReturnType<typeof readGrammar>;
type Node = Input['nodes'][number];
const block = rules<Input>('block_nesting'),
  interrupt = rules<Input>('block_interruption');
const inline = rules<Input>('inline_grammar'),
  dialect = rules<Input>('dialects_and_extensions');
const is = (kind: string, node: Node, c: Input) => {
  if (kind === 'bullet_list' || kind === 'ordered_list')
    return node.type === 'list' && !!node.ordered === (kind === 'ordered_list');
  if (kind === 'fenced_code') return node.type === 'code' && /^(?:`{3,}|~{3,})/.test(c.source(node));
  return node.type === kind;
};
function nested(parent: string, child: string) {
  return block(parent, parent + '_to_' + child, child, (c) =>
    c.nodes.some((p) => {
      if (!is(parent, p, c) || !('children' in p)) return false;
      const children: Node[] = p.type === 'list' ? p.children.flatMap((item) => item.children) : p.children;
      return children.some((n) => is(child, n, c));
    })
  );
}
function next(to: string, type: string, marker?: RegExp) {
  return interrupt('paragraph', 'para_to_' + to, to, (c) =>
    c.nodes.some(
      (p) =>
        'children' in p &&
        p.children.some(
          (n, i, a) =>
            n.type === type &&
            a[i - 1]?.type === 'paragraph' &&
            a[i - 1].position!.end.line + 1 === n.position!.start.line &&
            (!marker || marker.test(c.source(n)))
        )
    )
  );
}
const syntax = (pattern: RegExp, oracle?: RegExp) => (c: Input) =>
  pattern.test(c.md) && (!oracle || oracle.test(c.html));
const hasInline = (type: Node['type'], re: RegExp) => (c: Input) => c.has(type, (n) => re.test(c.source(n)));
export const t1 = [
  ...['bullet_list', 'ordered_list', 'fenced_code', 'table', 'blockquote'].map((child) => nested('blockquote', child)),
  nested('bullet_list', 'list'),
  nested('ordered_list', 'list'),
  nested('list', 'fenced_code'),
  nested('list', 'blockquote'),
  nested('list', 'table'),
  block('list', 'list_to_multi_paragraph', 'paragraph', (c) =>
    c.has('listItem', (n) => 'children' in n && n.children.filter((s) => s.type === 'paragraph').length > 1)
  ),
  next('atx_heading', 'heading', /^#/),
  next('blockquote', 'blockquote'),
  next('list', 'list'),
  next('thematic_break', 'thematicBreak'),
  interrupt('blockquote', 'blockquote_lazy_continuation', 'paragraph', (c) =>
    c.has(
      'blockquote',
      (n) =>
        n.type === 'blockquote' && n.children.some((p) => p.type === 'paragraph' && /\n {0,3}[^ >\s]/.test(c.source(p)))
    )
  ),
  interrupt('list', 'list_lazy_continuation', 'paragraph', (c) =>
    c.has(
      'listItem',
      (n) => n.type === 'listItem' && n.children.some((p) => p.type === 'paragraph' && /\n[^\s]/.test(c.source(p)))
    )
  ),
  interrupt('paragraph', 'para_to_setext_heading', 'setext_heading', hasInline('heading', /\n {0,3}(?:=+|-+)\s*$/)),
  inline('emphasis', 'nested_emph_strong', 'strong', (c) =>
    c.nodes.some(
      (n) =>
        (n.type === 'strong' || n.type === 'emphasis') &&
        n.children.some((k) => k.type === (n.type === 'strong' ? 'emphasis' : 'strong'))
    )
  ),
  inline('paragraph', 'multi_backtick_codespan', 'code_span', hasInline('inlineCode', /^`{2,}/)),
  inline(
    'paragraph',
    'link_escaped_or_entity_dest',
    'link',
    hasInline('link', /\]\(\s*<?[^\s]*(?:\\[^\w\s]|&(?:#\w+|\w+);)/)
  ),
  inline('paragraph', 'ref_link_collapsed_or_casefold', 'reference', (c) =>
    c.nodes.some(
      (n) =>
        n.type === 'linkReference' &&
        (n.referenceType === 'collapsed' ||
          c.nodes.some((d) => d.type === 'definition' && d.identifier === n.identifier && d.label !== n.label))
    )
  ),
  inline('paragraph', 'image_with_inline_alt', 'image', hasInline('image', /^!\[[^\]]*(?:[*_`]|\[)/)),
  inline(
    'paragraph',
    'gfm_autolink_trailing_punct',
    'link',
    (c) =>
      c.dialect === 'gfm' &&
      c.has(
        'link',
        (n) => /^(?:https?:\/\/|www\.)/.test(c.source(n)) && /^[.,!?;:)]/.test(c.md.slice(n.position!.end.offset))
      )
  ),
  inline('paragraph', 'strikethrough_tilde', 'strike', hasInline('delete', /^~/)),
  inline('table', 'table_escaped_pipe', 'table_cell', hasInline('tableCell', /\\\|/)),
  inline('table', 'table_empty_cell_and_align', 'table_cell', (c) =>
    c.nodes.some(
      (n) =>
        n.type === 'table' &&
        n.align?.some(Boolean) &&
        n.children.some((row) => row.children.some((cell) => !cell.children.length))
    )
  ),
  inline('paragraph', 'hard_break_spaces_and_backslash', 'break', (c) => c.has('break') && hardBreak.test(c.md)),
  inline('paragraph', 'html_entity_named_and_numeric', 'entity', (c) =>
    c.has(
      'text',
      (n) => /&(?:#[0-9]+|#x[\da-f]+|[a-z]\w+);/i.test(c.source(n)) && n.type === 'text' && n.value !== c.source(n)
    )
  ),
  inline('paragraph', 'raw_html_block_and_inline', 'html', (c) => c.has('html') && /<[a-z][^>]*>/i.test(c.md)),
  inline(
    'html',
    'disallowed_raw_html_tagfilter',
    'escaped_html',
    (c) =>
      c.has('html', (n) =>
        /<\/?(?:script|title|style|textarea|iframe|xmp|noembed|noframes|plaintext)\b/i.test(c.source(n))
      ) && /&lt;\/?(?:script|title|style|textarea|iframe|xmp|noembed|noframes|plaintext)\b/i.test(c.html)
  ),
  dialect(
    'document',
    'yaml_frontmatter',
    'metadata',
    (c) => yaml.test(c.md) && !c.html.includes(c.md.split(/\r?\n/)[1])
  ),
  dialect(
    'document',
    'toml_frontmatter',
    'metadata',
    (c) => toml.test(c.md) && !c.html.includes(c.md.split(/\r?\n/)[1])
  ),
  dialect(
    'blockquote',
    'github_alerts_callout',
    'alert',
    syntax(/^> \[!(?:NOTE|TIP|WARNING|CAUTION|IMPORTANT)\]/im, /markdown-alert/i)
  ),
  dialect('blockquote', 'obsidian_callout_foldable', 'callout', syntax(/^> \[![\w-]+\][+-]/m, /callout/i)),
  dialect(
    'paragraph',
    'wikilink_alias_or_embed',
    'wiki',
    syntax(/!?\[\[[^|\]]+\|[^\]]+\]\]|!\[\[[^\]]+\]\]/, /<(?:a|img)\b/)
  ),
  dialect('paragraph', 'math_inline_vs_currency', 'math', syntax(/(?<!\$)\$[^\s$\d][^$\n]*\$(?!\$)/, /math-inline/i)),
  dialect('document', 'math_display_block', 'math', syntax(/^\$\$[\s\S]+?\$\$/m, /math-display/i)),
  dialect('paragraph', 'footnote_multipara_or_ref', 'footnote', syntax(/\[\^[^\]]+\](?!:)/, /footnote|<sup/i)),
  dialect('paragraph', 'definition_list', 'definition', syntax(/\S[^\n]*\n+(?: {0,3}):\s+\S/, /<dl\b/)),
  dialect('atx_heading', 'heading_attributes', 'attributes', syntax(/^#+ .+\{[#.][^}]+\}/m, /<h\d [^>]*(?:id|class)=/)),
  dialect(
    'document',
    'fenced_directive_container',
    'directive',
    syntax(/^:{3,} *\w+[^\n]*\n[\s\S]*^:{3,}\s*$/m, /<(?:div|aside|section)\b/)
  ),
  dialect(
    'paragraph',
    'subscript_or_superscript',
    'script',
    syntax(/(?<!~)~[^~\s]+~(?!~)|\^[^^\s]+\^/, /<(?:sub|sup)>/)
  ),
  dialect(
    'paragraph',
    'ofm_highlight_or_comment',
    'annotation',
    (c) =>
      c.dialect === 'ofm' &&
      ((/==.+==/.test(c.md) && /<mark>/.test(c.html)) ||
        /%%(.+?)%%/.exec(c.md)?.some((s, i) => i === 1 && !c.html.includes(s)) === true)
  ),
  dialect('paragraph', 'smart_punct_typographer', 'typography', syntax(/---?|\.{3}|["']/, /[—–…“”‘’]/)),
  dialect(
    'document',
    'unicode_cjk_emoji_zwj_crlf',
    'unicode',
    syntax(/\p{Script=Han}|\p{Extended_Pictographic}|\u200d|\r\n/u)
  )
];
