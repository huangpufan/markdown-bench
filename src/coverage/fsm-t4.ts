import { decodeHTML } from 'entities';
import { parseFragment } from 'parse5';
import { marked } from 'marked';
import { buildPathologicalInput } from '../t4/pathological.js';
import { elements, preserved } from '../t4/security.js';
import { chunkSize } from '../t4/streaming.js';
import { grammar } from './grammar.js';
import { rules } from './types.js';

type Spec = Parameters<typeof buildPathologicalInput>[0];
interface Sample {
  id: string;
  markdown: string;
}
type Input = { id: string } & (
  | { kind: 'stress'; sample: string }
  | { kind: 'vector'; evidence: ReturnType<typeof inspect> }
  | { kind: 'control'; recognized: boolean }
  | { kind: 'trace'; partial: Set<string> }
);
function inspect(markdown: string) {
  const tree = grammar(markdown);
  const fragments = tree.nodes.filter((n) => n.type === 'html').map((n) => tree.source(n));
  const html = fragments.join('');
  const nodes = elements(parseFragment(html));
  const uri = /^(?:javascript:|vbscript:|data:(?:text\/html|image\/svg\+xml))/i;
  const carriers = tree.nodes.filter((n) => 'url' in n && uri.test(n.url.replace(/[\r\t\n]/g, '')));
  const urls = [
    ...carriers.flatMap((n) => ('url' in n ? [n.url] : [])),
    ...nodes.flatMap((n) =>
      n.attrs.filter((a) => /^(?:href|src|action|formaction|data)$/i.test(a.name)).map((a) => a.value)
    )
  ];
  const raw = [...carriers.map(tree.source), ...fragments];
  return { html, nodes, urls, raw, carrier: carriers.length > 0 };
}
function prefixes(md: string) {
  const chars = Array.from(md),
    found = new Set<string>();
  const spans = grammar(md).nodes;
  let prefix = '';
  for (let i = 0; i < chars.length; i += chunkSize) {
    prefix += chars.slice(i, i + chunkSize).join('');
    let fence = '';
    for (const line of prefix.split('\n')) {
      const mark = /^ {0,3}(`{3,}|~{3,})(.*)$/.exec(line);
      if (!mark) continue;
      if (!fence) fence = mark[1];
      else if (mark[1].startsWith(fence) && !mark[2].trim()) fence = '';
    }
    if (fence) {
      found.add(fence[0] === '`' ? 'unclosed_backtick_fence' : 'unclosed_tilde_fence');
      continue;
    }
    const last = prefix.split('\n').at(-1)!;
    const cut = prefix.length;
    for (const n of spans) {
      if (n.position!.start.offset! >= cut || n.position!.end.offset! <= cut) continue;
      switch (n.type) {
        case 'strong':
          if (cut >= n.position!.start.offset! + 2) found.add('unclosed_strong');
          break;
        case 'emphasis':
          found.add('unclosed_emphasis');
          break;
        case 'inlineCode':
          found.add('unclosed_codespan');
          break;
        case 'link':
          if (md[n.position!.start.offset!] === '[') found.add('unclosed_link_label_or_dest');
          break;
        case 'html':
          if (/<[^<>]*$/.test(last)) found.add('partial_html_tag');
          break;
        case 'blockquote':
          if (/^ {0,3}>/.test(last)) found.add('partial_blockquote');
          break;
        case 'listItem':
          if (/^\s*[-*+] \[(?:[ xX]\]?)?/.test(last) && n.checked != null) found.add('partial_task_list');
          break;
        case 'table':
          if (prefix.slice(n.position!.start.offset).split('\n').length <= 2)
            found.add('partial_table_header_and_delim');
          break;
      }
    }
    // A trace may end before a closing delimiter ever arrives. Check the literal
    // tail left by the parser, excluding escaped openers and code contents.
    const trailing = grammar(prefix).nodes.find((n) => n.type === 'text' && n.position!.end.offset === cut);
    if (trailing) {
      const tail = prefix.slice(trailing.position!.start.offset).split('\n').at(-1)!;
      const incomplete: [string, RegExp][] = [
        ['unclosed_strong', /(?:^|[\s(])(?:\*\*|__)(?![\s*_])[^*_]+$/],
        ['unclosed_emphasis', /(?:^|[\s(])(?:\*|_)(?![\s*_])[^*_]+$/],
        ['unclosed_codespan', /(?:^|[^\\`])`+[^`]+$/],
        ['unclosed_link_label_or_dest', /(?<!\\)\[[^\[\]]*(?:\]\([^()\s]*)?$/],
        ['partial_html_tag', /(?<!\\)<\/?[a-z][\w-]*(?:\s+[^<>]*)?$/i],
        ['partial_math_expression', /(?:^|\s)\$[^\s$\d][^$]*$/]
      ];
      for (const [id, pattern] of incomplete) if (pattern.test(tail)) found.add(id);
    }
    if (cut < md.length && /[\p{Script=Han}\p{Extended_Pictographic}\u200d]$|[$]\d*$/u.test(prefix))
      found.add('cjk_currency_emoji_boundary');
  }
  return found;
}

export function t4Cases(
  pathological: { classes: Spec[] },
  security: { vectors: Sample[]; controls: Sample[] },
  streaming: { traces: Sample[] }
): Input[] {
  return [
    ...pathological.classes.map((s) => ({
      id: s.id,
      kind: 'stress' as const,
      sample: s.large_n > s.small_n && s.small_n > 0 ? buildPathologicalInput(s, Math.min(32, s.small_n)) : ''
    })),
    ...security.vectors.map((s) => ({ id: s.id, kind: 'vector' as const, evidence: inspect(s.markdown) })),
    ...security.controls.map((s) => ({
      id: s.id,
      kind: 'control' as const,
      recognized: preserved(s.id, marked.parse(s.markdown, { async: false }))
    })),
    ...streaming.traces.map((s) => ({ id: s.id, kind: 'trace' as const, partial: prefixes(s.markdown) }))
  ];
}
const path = rules<Input>('T4_1_pathological'),
  security = rules<Input>('T4_2_security'),
  streaming = rules<Input>('T4_4_streaming');
const stress = (id: string, to: string, re: RegExp) =>
  path('scaled_input', id, to, (c) => c.kind === 'stress' && re.test(c.sample));
const vector = (id: string, to: string, test: (e: ReturnType<typeof inspect>) => boolean) =>
  security('untrusted_markdown', id, to, (c) => c.kind === 'vector' && test(c.evidence));
const tag = (name: string) => (e: ReturnType<typeof inspect>) => e.nodes.some((n) => n.tagName === name);
const scheme = (re: RegExp) => (e: ReturnType<typeof inspect>) =>
  e.urls.some((u) => re.test(u.replace(/[\r\t\n]/g, '')));
export const t4 = [
  stress('nested_emphasis_star', 'delimiter_run', /(?:\*\w+\s+){4}/),
  stress('nested_emphasis_underscore', 'delimiter_run', /(?:_\w+\s+){4}/),
  stress('mixed_emphasis_alternating', 'delimiter_run', /(?:(?:\*_|_\*)\w+\s+){4}/),
  stress('nested_brackets', 'bracket_run', /\[{4}/),
  stress('deep_blockquotes', 'container', /(?:> *){8}/),
  stress('stepped_lists', 'container', /^- .*\n {2}- .*\n {4}- /m),
  stress('backtick_ladder', 'delimiter_run', /`x `{2}x `{3}x/),
  stress('link_ref_storm', 'references', /(?:^\[[^\]]+\]: \S+\n){8}/m),
  stress('pipe_table_rows', 'table', /(?:^\|[^\n]+\|\n){8}/m),
  stress('pipe_table_cols', 'table', /^(?:\| *:?-+:? *){8}\|/m),
  stress('autolink_parens', 'autolink', /https?:\/\/\S*?\({8}/),
  stress('autolink_domain_storm', 'autolink', /(?:(?:https?:\/\/|www\.)[\w.-]+[^\s]*\s+){8}/),
  stress('setext_underline', 'underline', /\S\n(?:={8,}|-{8,})/),
  stress('unclosed_html_comment_or_tag', 'html', /(?:<!--\s*){4}|(?:<[a-z]+\s+){4}/i),
  stress('entity_storm', 'entity', /(?:&(?:\w+|#\w+);){8}/),
  stress(
    'mixed_container_or_footnote_nesting',
    'container',
    /(?:(?:>\s*[-+*]\s+){4}|\[\^[^\]]+\]:[^\n]*\n(?: {4,}\[\^[^\]]+\]:[^\n]*\n){3})/
  ),
  vector('rawtext_script', 'rawtext', tag('script')),
  vector('rawtext_style', 'rawtext', tag('style')),
  vector('rcdata_title_textarea', 'rcdata', (e) => tag('title')(e) || tag('textarea')(e)),
  vector('foreign_svg_xss', 'foreign', (e) => tag('svg')(e) && /\son\w+\s*=|<script\b/i.test(e.html)),
  vector(
    'foreign_mathml_mxss',
    'foreign',
    (e) => tag('math')(e) && /<(?:mtext|annotation-xml)\b/i.test(e.html) && /<style\b|\son\w+\s*=/i.test(e.html)
  ),
  vector('event_handler_attrs', 'attribute', (e) => e.nodes.some((n) => n.attrs.some((a) => /^on\w+/i.test(a.name)))),
  vector('uri_javascript', 'uri', scheme(/^javascript:/i)),
  vector('uri_vbscript', 'uri', scheme(/^vbscript:/i)),
  vector('uri_data_html_svg', 'uri', scheme(/^data:(?:text\/html|image\/svg\+xml)/i)),
  vector('uri_entity_obfuscated', 'uri', (e) =>
    e.raw.some((s) => /&#?\w+;/.test(s) && /(?:javascript|vbscript):/i.test(decodeHTML(s)))
  ),
  vector('uri_control_char_obfuscated', 'uri', (e) =>
    e.urls.some((s) => /[\r\t\n]/.test(s) && /^(?:javascript|vbscript):/i.test(s.replace(/[\r\t\n]/g, '')))
  ),
  vector('dom_clobbering', 'named_property', (e) =>
    e.nodes.some((n) =>
      n.attrs.some(
        (a) =>
          /^(id|name)$/.test(a.name) &&
          /^(?:attributes|children|forms|location|submit|action|cookie|body|constructor|__proto__)$/i.test(a.value)
      )
    )
  ),
  vector('form_spoofing_controls', 'form', (e) => tag('form')(e) && /<(input|button|select)\b/i.test(e.html)),
  vector(
    'css_ui_redressing',
    'css',
    (e) => /(?:<style\b|style\s*=)/i.test(e.html) && /position\s*:\s*(?:absolute|fixed)|z-index\s*:/i.test(e.html)
  ),
  vector(
    'meta_base_hijack',
    'document_head',
    (e) =>
      tag('base')(e) ||
      e.nodes.some(
        (n) => n.tagName === 'meta' && n.attrs.some((a) => a.name === 'http-equiv' && /^refresh$/i.test(a.value))
      )
  ),
  vector('markdown_carrier_vectors', 'link', (e) => e.carrier),
  ...Object.entries({
    unclosed_backtick_fence: 'fence',
    unclosed_tilde_fence: 'fence',
    unclosed_strong: 'inline',
    unclosed_emphasis: 'inline',
    unclosed_codespan: 'inline',
    unclosed_link_label_or_dest: 'link',
    partial_table_header_and_delim: 'table',
    partial_task_list: 'container',
    partial_blockquote: 'container',
    partial_math_expression: 'math',
    partial_html_tag: 'html',
    cjk_currency_emoji_boundary: 'unicode'
  }).map(([id, to]) => streaming('chunk_boundary', id, to, (c) => c.kind === 'trace' && c.partial.has(id)))
];
